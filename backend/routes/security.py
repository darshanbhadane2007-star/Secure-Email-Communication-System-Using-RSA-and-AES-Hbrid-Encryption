import base64
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from backend.models import db, SecurityLog
from backend.middleware.auth import token_required
from Crypto.PublicKey import RSA
from Crypto.Signature import pss
from Crypto.Hash import SHA256

security_bp = Blueprint('security', __name__, url_prefix='/api/security')

@security_bp.route('/activity', methods=['GET'])
@token_required
def get_security_activity(current_user):
    """Returns the user's security log history."""
    logs = SecurityLog.query.filter_by(user_id=current_user.id).order_by(SecurityLog.timestamp.desc()).limit(50).all()
    return jsonify({
        'logs': [l.to_dict() for l in logs]
    }), 200

@security_bp.route('/change-password', methods=['POST'])
@token_required
def change_password(current_user):
    data = request.get_json() or {}
    current_password = data.get('current_password', '')
    new_password = data.get('new_password', '')

    if not current_password or not new_password:
        return jsonify({'error': 'Current password and new password are required'}), 400

    if len(new_password) < 8:
        return jsonify({'error': 'New password must be at least 8 characters long'}), 400

    if not check_password_hash(current_user.password_hash, current_password):
        log = SecurityLog(user_id=current_user.id, action='PASSWORD_CHANGE', status='FAILED', details='Wrong current password')
        db.session.add(log)
        db.session.commit()
        return jsonify({'error': 'Incorrect current password'}), 401

    current_user.password_hash = generate_password_hash(new_password)
    log = SecurityLog(user_id=current_user.id, action='PASSWORD_CHANGE', status='SUCCESS', details='Password updated successfully')
    db.session.add(log)
    db.session.commit()

    return jsonify({'message': 'Password changed successfully'}), 200

@security_bp.route('/verify-signature', methods=['POST'])
def verify_signature():
    """
    Server-side verification tool using PyCryptodome.
    Demonstrates RSA-PSS verification on public key and message digest.
    """
    data = request.get_json() or {}
    public_key_pem = data.get('public_key')
    payload = data.get('payload', '') # string payload
    signature_b64 = data.get('signature', '')

    if not public_key_pem or not payload or not signature_b64:
        return jsonify({'error': 'public_key, payload, and signature are required'}), 400

    try:
        rsa_key = RSA.import_key(public_key_pem)
        h = SHA256.new(payload.encode('utf-8'))
        sig = base64.b64decode(signature_b64)
        verifier = pss.new(rsa_key)
        verifier.verify(h, sig)
        return jsonify({'valid': True, 'message': 'RSA-PSS Digital Signature verified successfully'}), 200
    except (ValueError, TypeError) as e:
        return jsonify({'valid': False, 'error': f'Signature verification failed: {str(e)}'}), 200
    except Exception as e:
        return jsonify({'valid': False, 'error': str(e)}), 400
