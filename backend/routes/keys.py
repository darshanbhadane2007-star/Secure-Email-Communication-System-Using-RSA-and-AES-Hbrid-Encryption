from flask import Blueprint, request, jsonify
from backend.models import db, User, EncryptionKey, SecurityLog
from backend.middleware.auth import token_required

keys_bp = Blueprint('keys', __name__, url_prefix='/api/keys')

@keys_bp.route('/generate', methods=['POST'])
@token_required
def upload_generated_keys(current_user):
    """
    Registers the user's client-side generated public keys and fingerprint.
    Private keys are NEVER sent to this endpoint or stored on the server.
    """
    data = request.get_json() or {}
    public_encryption_key = data.get('public_encryption_key') # RSA-OAEP public key
    public_signing_key = data.get('public_signing_key')       # RSA-PSS public key
    fingerprint = data.get('fingerprint')

    if not public_encryption_key or not public_signing_key or not fingerprint:
        return jsonify({'error': 'public_encryption_key, public_signing_key, and fingerprint are required'}), 400

    existing_key = EncryptionKey.query.filter_by(user_id=current_user.id).order_by(EncryptionKey.key_version.desc()).first()
    version = (existing_key.key_version + 1) if existing_key else 1

    key_record = EncryptionKey(
        user_id=current_user.id,
        public_encryption_key=public_encryption_key,
        public_signing_key=public_signing_key,
        fingerprint=fingerprint,
        key_version=version
    )
    db.session.add(key_record)

    log = SecurityLog(
        user_id=current_user.id, 
        action='KEY_PUBLISHED', 
        status='SUCCESS', 
        details=f"Published key version {version} with fingerprint: {fingerprint[:16]}..."
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'message': 'Cryptographic public keys published successfully',
        'key': key_record.to_dict()
    }), 201

@keys_bp.route('/public/<email>', methods=['GET'])
@token_required
def get_public_key(current_user, email):
    """
    Lookup public keys for a specific recipient email address.
    Returns recipient public RSA-OAEP and RSA-PSS keys along with fingerprint.
    """
    target_email = email.strip().lower()
    target_user = User.query.filter_by(email=target_email).first()

    if not target_user:
        return jsonify({'error': f'User with email {target_email} not found'}), 404

    key_record = EncryptionKey.query.filter_by(user_id=target_user.id).order_by(EncryptionKey.key_version.desc()).first()
    if not key_record:
        return jsonify({
            'error': f'Recipient {target_email} has not generated cryptographic keys yet. They must log in and generate keys before receiving encrypted messages.'
        }), 404

    return jsonify({
        'user_id': target_user.id,
        'email': target_user.email,
        'name': target_user.name,
        'public_encryption_key': key_record.public_encryption_key,
        'public_signing_key': key_record.public_signing_key,
        'fingerprint': key_record.fingerprint,
        'key_version': key_record.key_version
    }), 200

@keys_bp.route('/my-keys', methods=['GET'])
@token_required
def get_my_keys(current_user):
    """Returns all public key records published by the current user."""
    keys = EncryptionKey.query.filter_by(user_id=current_user.id).order_by(EncryptionKey.key_version.desc()).all()
    return jsonify({
        'keys': [k.to_dict() for k in keys],
        'active_key': keys[0].to_dict() if keys else None
    }), 200

@keys_bp.route('/rotate', methods=['POST'])
@token_required
def rotate_keys(current_user):
    """Rotates user keys by creating a new key version."""
    data = request.get_json() or {}
    public_encryption_key = data.get('public_encryption_key')
    public_signing_key = data.get('public_signing_key')
    fingerprint = data.get('fingerprint')

    if not public_encryption_key or not public_signing_key or not fingerprint:
        return jsonify({'error': 'public_encryption_key, public_signing_key, and fingerprint are required'}), 400

    latest_key = EncryptionKey.query.filter_by(user_id=current_user.id).order_by(EncryptionKey.key_version.desc()).first()
    new_version = (latest_key.key_version + 1) if latest_key else 1

    new_key = EncryptionKey(
        user_id=current_user.id,
        public_encryption_key=public_encryption_key,
        public_signing_key=public_signing_key,
        fingerprint=fingerprint,
        key_version=new_version
    )
    db.session.add(new_key)

    log = SecurityLog(
        user_id=current_user.id, 
        action='KEY_ROTATED', 
        status='SUCCESS', 
        details=f"Rotated key to version {new_version} (Fingerprint: {fingerprint[:16]}...)"
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'message': f'Cryptographic key successfully rotated to version {new_version}',
        'key': new_key.to_dict()
    }), 201
