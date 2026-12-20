import re
import time
from flask import g
from backend.models import RevokedSession
from flask import Blueprint, request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from backend.models import db, User, SecurityLog, EncryptionKey
from backend.middleware.auth import generate_jwt, token_required

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

EMAIL_REGEX = r'^[\w\.-]+@[\w\.-]+\.\w+$'

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400

    if not re.match(EMAIL_REGEX, email):
        return jsonify({'error': 'Invalid email address format'}), 400

    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters long'}), 400

    existing_user = User.query.filter_by(email=email).first()
    if existing_user:
        return jsonify({'error': 'An account with this email already exists'}), 409

    password_hash = generate_password_hash(password)
    user = User(name=name, email=email, password_hash=password_hash)
    db.session.add(user)
    db.session.flush()

    # Log successful registration
    log = SecurityLog(user_id=user.id, action='USER_REGISTER', status='SUCCESS', details=f"Registered user: {email}")
    db.session.add(log)
    db.session.commit()

    token = generate_jwt(user.id, user.email)

    return jsonify({
        'message': 'Account created successfully',
        'token': token,
        'user': user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        # Log failed attempt
        if user:
            log = SecurityLog(user_id=user.id, action='AUTH_LOGIN', status='FAILED', details='Invalid password attempt')
            db.session.add(log)
            db.session.commit()
        return jsonify({'error': 'Invalid email or password'}), 401

    # Log successful login
    log = SecurityLog(user_id=user.id, action='AUTH_LOGIN', status='SUCCESS', details='User logged in successfully')
    db.session.add(log)
    db.session.commit()

    token = generate_jwt(user.id, user.email)
    
    # Check if user already published encryption keys
    key_record = EncryptionKey.query.filter_by(user_id=user.id).order_by(EncryptionKey.key_version.desc()).first()

    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': user.to_dict(),
        'has_keys': key_record is not None,
        'key_fingerprint': key_record.fingerprint if key_record else None
    }), 200

@auth_bp.route('/logout', methods=['POST'])
@token_required
def logout(current_user):
    RevokedSession.query.filter(RevokedSession.expires_at <= int(time.time())).delete()
    db.session.add(RevokedSession(digest=g.session_digest, expires_at=g.session_expiry))
    log = SecurityLog(user_id=current_user.id, action='AUTH_LOGOUT', status='SUCCESS', details='User logged out')
    db.session.add(log)
    db.session.commit()
    return jsonify({'message': 'Logged out successfully'}), 200

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_me(current_user):
    key_record = EncryptionKey.query.filter_by(user_id=current_user.id).order_by(EncryptionKey.key_version.desc()).first()
    return jsonify({
        'user': current_user.to_dict(),
        'has_keys': key_record is not None,
        'key_info': key_record.to_dict() if key_record else None
    }), 200

