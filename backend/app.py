import os
import sys
from pathlib import Path
from datetime import datetime, timezone

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from flask import Flask, jsonify, request
from flask_cors import CORS
from backend.config.config import config_by_name
from backend.models import db, User, EncryptionKey, Message, Attachment, SecurityLog

def create_app(config_name=None):
    if config_name is None:
        config_name = os.getenv('FLASK_ENV', 'development')

    app = Flask(__name__)
    app.config.from_object(config_by_name.get(config_name, config_by_name['default']))

    # Configure CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": app.config.get('CORS_ORIGINS', ['http://localhost:5173', 'http://127.0.0.1:5173']),
            "methods": ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"],
            "supports_credentials": True
        }
    })

    # Initialize extensions
    db.init_app(app)

    # Register Blueprints
    from backend.routes.auth import auth_bp
    from backend.routes.keys import keys_bp
    from backend.routes.messages import messages_bp
    from backend.routes.security import security_bp
    from backend.routes.math_lab import math_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(keys_bp)
    app.register_blueprint(messages_bp)
    app.register_blueprint(security_bp)
    app.register_blueprint(math_bp)

    app.config['MAX_CONTENT_LENGTH'] = 200000

    @app.before_request
    def validate_fields():
        if request.method != 'POST' or request.path not in (
            '/api/auth/login', '/api/auth/register', '/api/keys/generate', '/api/messages/send'
        ):
            return
        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return jsonify(error='Expected a JSON object'), 400
        for field, value in body.items():
            if field == 'key_version' and request.path == '/api/messages/send':
                if type(value) is not int or not 1 <= value <= 2147483647:
                    return jsonify(error='Invalid key version'), 400
            elif not isinstance(value, str) or (request.path.startswith('/api/auth/') and len(value) > 256):
                return jsonify(error='Invalid field type or length'), 400

    @app.errorhandler(413)
    def too_large(error):
        return jsonify(error='Request too large. Shorten your message and retry.'), 413

    @app.after_request
    def protect_private_data(response):
        response.headers['Cache-Control'] = 'no-store'
        return response

    # Health check route
    @app.route('/api/health', methods=['GET'])
    def health_check():
        db_status = "connected"
        try:
            # Check database connectivity
            db.session.execute(db.text('SELECT 1'))
        except Exception:
            db_status = "unavailable"

        return jsonify({
            'status': 'healthy' if db_status == 'connected' else 'degraded',
            'service': 'SecureMail Cryptographic Backend',
            'version': '1.0.0',
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'database': db_status,
            'cryptography': {
                'asymmetric': 'RSA-OAEP-2048/3072 (SHA-256)',
                'symmetric': 'AES-256-GCM',
                'signature': 'RSA-PSS (SHA-256)',
                'digest': 'SHA-256'
            }
        }), 200 if db_status == "connected" else 503

    # Global error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Resource not found', 'status': 404}), 404

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({'error': 'Internal server error', 'status': 500}), 500

    # Auto-create tables in development
    with app.app_context():
        db.create_all()

    return app

app = create_app()

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port)

