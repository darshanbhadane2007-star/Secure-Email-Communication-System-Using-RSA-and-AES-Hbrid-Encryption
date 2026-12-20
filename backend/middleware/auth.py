import secrets
import hmac
import hashlib
import base64
import json
import time
from functools import wraps
from flask import request, jsonify, current_app, g
from backend.models import User, RevokedSession

def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def base64url_decode(data: str) -> bytes:
    padding = '=' * (4 - (len(data) % 4)) if (len(data) % 4) != 0 else ''
    return base64.urlsafe_b64decode(data + padding)

def generate_jwt(user_id: int, email: str, expires_in_seconds: int = 86400) -> str:
    """Generate a signed HMAC-SHA256 JWT token without external third-party dependencies."""
    secret = current_app.config['SECRET_KEY'].encode('utf-8')
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": user_id,
        "jti": secrets.token_hex(16),
        "email": email,
        "iat": int(time.time()),
        "exp": int(time.time()) + expires_in_seconds
    }

    header_b64 = base64url_encode(json.dumps(header, separators=(',', ':')).encode('utf-8'))
    payload_b64 = base64url_encode(json.dumps(payload, separators=(',', ':')).encode('utf-8'))
    signing_input = f"{header_b64}.{payload_b64}".encode('utf-8')
    
    signature = hmac.new(secret, signing_input, hashlib.sha256).digest()
    signature_b64 = base64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{signature_b64}"

def verify_jwt(token: str):
    """Verify HMAC-SHA256 signature and expiration time."""
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        
        header_b64, payload_b64, signature_b64 = parts
        secret = current_app.config['SECRET_KEY'].encode('utf-8')
        signing_input = f"{header_b64}.{payload_b64}".encode('utf-8')
        
        expected_sig = hmac.new(secret, signing_input, hashlib.sha256).digest()
        provided_sig = base64url_decode(signature_b64)

        if not hmac.compare_digest(expected_sig, provided_sig):
            return None

        payload = json.loads(base64url_decode(payload_b64).decode('utf-8'))
        if payload.get('exp', 0) <= int(time.time()):
            return None # Expired

        return payload
    except Exception:
        return None

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Authentication token is required', 'status': 401}), 401

        token = auth_header.split(' ', 1)[1].strip()
        payload = verify_jwt(token)
        if not payload:
            return jsonify({'error': 'Invalid or expired authentication token', 'status': 401}), 401

        from backend.models import db
        g.session_digest = hashlib.sha256(token.rsplit('.', 1)[0].encode()).hexdigest()
        g.session_expiry = payload['exp']
        if db.session.get(RevokedSession, g.session_digest):
            return jsonify({'error': 'Session has ended', 'status': 401}), 401
        current_user = db.session.get(User, payload.get('sub'))
        if not current_user:
            return jsonify({'error': 'User account not found', 'status': 401}), 401

        return f(current_user, *args, **kwargs)
    return decorated

