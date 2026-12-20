from flask import Blueprint, request, jsonify
from backend.models import db, User, Message, EncryptionKey, SecurityLog
from backend.middleware.auth import token_required

messages_bp = Blueprint('messages', __name__, url_prefix='/api/messages')

@messages_bp.route('/send', methods=['POST'])
@token_required
def send_message(current_user):
    """
    Receives an end-to-end encrypted message envelope.
    All data (subject, body, AES key) must arrive already encrypted from the client.
    """
    data = request.get_json() or {}
    receiver_email = data.get('receiver_email', '').strip().lower()
    encrypted_subject = data.get('encrypted_subject')
    encrypted_body = data.get('encrypted_body')
    encrypted_aes_key = data.get('encrypted_aes_key')
    nonce = data.get('nonce')
    auth_tag = data.get('auth_tag')
    signature = data.get('signature')
    key_version = data.get('key_version', 1)

    if not all([receiver_email, encrypted_subject, encrypted_body, encrypted_aes_key, nonce, auth_tag, signature]):
        return jsonify({'error': 'Missing required cryptographic envelope fields'}), 400

    receiver = User.query.filter_by(email=receiver_email).first()
    if not receiver:
        return jsonify({'error': f'Recipient {receiver_email} does not exist'}), 404

    # Verify receiver has keys published
    receiver_key = EncryptionKey.query.filter_by(user_id=receiver.id).order_by(EncryptionKey.key_version.desc()).first()
    if not receiver_key:
        return jsonify({'error': f'Recipient {receiver_email} has not generated cryptographic keys'}), 400

    # Ensure sender has signing key
    sender_key = EncryptionKey.query.filter_by(user_id=current_user.id).order_by(EncryptionKey.key_version.desc()).first()
    if not sender_key:
        return jsonify({'error': 'You must generate your own cryptographic keys before sending messages'}), 400

    if receiver_key.key_version != key_version:
        return jsonify({'error': 'The recipient changed keys. Send again to use their latest key.'}), 409
    if data.get('sender_fingerprint', sender_key.fingerprint) != sender_key.fingerprint:
        return jsonify({'error': 'Unlock your latest key backup before sending.'}), 409

    msg = Message(
        sender_id=current_user.id,
        receiver_id=receiver.id,
        encrypted_subject=encrypted_subject,
        encrypted_body=encrypted_body,
        encrypted_aes_key=encrypted_aes_key,
        nonce=nonce,
        auth_tag=auth_tag,
        signature=signature,
        key_version=key_version
    )
    db.session.add(msg)
    db.session.flush()

    # Security Log
    log = SecurityLog(
        user_id=current_user.id,
        action='MESSAGE_SENT',
        status='SUCCESS',
        details=f"Encrypted message sent to {receiver_email} (ID: {msg.id})"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'message': 'Encrypted email dispatched successfully',
        'message_id': msg.id,
        'sent_at': msg.sent_at.isoformat()
    }), 201

@messages_bp.route('/inbox', methods=['GET'])
@token_required
def get_inbox(current_user):
    """Retrieves all encrypted messages addressed to the current user."""
    messages = Message.query.filter_by(receiver_id=current_user.id).order_by(Message.sent_at.desc()).all()
    return jsonify({
        'messages': [m.to_dict() for m in messages],
        'total': len(messages),
        'unread': sum(1 for m in messages if not m.is_read)
    }), 200

@messages_bp.route('/sent', methods=['GET'])
@token_required
def get_sent(current_user):
    """Retrieves all encrypted messages sent by the current user."""
    messages = Message.query.filter_by(sender_id=current_user.id).order_by(Message.sent_at.desc()).all()
    return jsonify({
        'messages': [m.to_dict() for m in messages],
        'total': len(messages)
    }), 200

@messages_bp.route('/stats', methods=['GET'])
@token_required
def get_stats(current_user):
    """Retrieves dashboard counts and message statistics."""
    inbox_count = Message.query.filter_by(receiver_id=current_user.id).count()
    unread_count = Message.query.filter_by(receiver_id=current_user.id, is_read=False).count()
    sent_count = Message.query.filter_by(sender_id=current_user.id).count()

    recent_logs = SecurityLog.query.filter_by(user_id=current_user.id).order_by(SecurityLog.timestamp.desc()).limit(5).all()

    return jsonify({
        'total_received': inbox_count,
        'total_sent': sent_count,
        'unread_messages': unread_count,
        'encrypted_messages': inbox_count + sent_count,
        'recent_activities': [l.to_dict() for l in recent_logs]
    }), 200

@messages_bp.route('/<int:message_id>', methods=['GET'])
@token_required
def get_message_detail(current_user, message_id):
    """
    Retrieves full message envelope along with sender's public signing key for verification.
    Strict authorization: caller must be sender or recipient.
    """
    msg = db.session.get(Message, message_id)
    if not msg:
        return jsonify({'error': 'Message not found'}), 404

    if msg.receiver_id != current_user.id and msg.sender_id != current_user.id:
        # Unauthorized attempt logged
        log = SecurityLog(
            user_id=current_user.id,
            action='UNAUTHORIZED_ACCESS_ATTEMPT',
            status='ALERT',
            details=f"Unauthorized access attempt to message ID {message_id}"
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({'error': 'Access denied: You are neither the sender nor recipient of this message'}), 403

    # Mark as read if user is the receiver
    if msg.receiver_id == current_user.id and not msg.is_read:
        msg.is_read = True
        db.session.commit()

    # Get sender's public signing key for signature verification
    # Keep old messages verifiable after a sender rotates keys.
    sender_key = (EncryptionKey.query.filter_by(user_id=msg.sender_id)
                  .filter(EncryptionKey.created_at <= msg.sent_at)
                  .order_by(EncryptionKey.key_version.desc()).first())

    data = msg.to_dict()
    data['sender_signing_key'] = sender_key.public_signing_key if sender_key else None
    data['sender_key_fingerprint'] = sender_key.fingerprint if sender_key else None

    return jsonify(data), 200

@messages_bp.route('/<int:message_id>/read', methods=['PATCH'])
@token_required
def mark_read(current_user, message_id):
    msg = db.session.get(Message, message_id)
    if not msg:
        return jsonify({'error': 'Message not found'}), 404

    if msg.receiver_id != current_user.id:
        return jsonify({'error': 'Access denied'}), 403

    msg.is_read = True
    db.session.commit()
    return jsonify({'message': 'Message marked as read', 'is_read': True}), 200

@messages_bp.route('/<int:message_id>', methods=['DELETE'])
@token_required
def delete_message(current_user, message_id):
    msg = db.session.get(Message, message_id)
    if not msg:
        return jsonify({'error': 'Message not found'}), 404

    if msg.receiver_id != current_user.id and msg.sender_id != current_user.id:
        return jsonify({'error': 'Access denied'}), 403

    db.session.delete(msg)
    db.session.commit()

    log = SecurityLog(
        user_id=current_user.id,
        action='MESSAGE_DELETED',
        status='SUCCESS',
        details=f"Deleted message envelope ID {message_id}"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({'message': 'Message deleted successfully'}), 200

