from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class RevokedSession(db.Model):
    __tablename__ = 'revoked_sessions'
    digest = db.Column(db.String(64), primary_key=True)
    expires_at = db.Column(db.Integer, nullable=False, index=True)


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Relationships
    keys = db.relationship('EncryptionKey', backref='user', lazy=True, cascade='all, delete-orphan')
    sent_messages = db.relationship('Message', foreign_keys='Message.sender_id', backref='sender', lazy=True)
    received_messages = db.relationship('Message', foreign_keys='Message.receiver_id', backref='receiver', lazy=True)
    security_logs = db.relationship('SecurityLog', backref='user', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class EncryptionKey(db.Model):
    __tablename__ = 'encryption_keys'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    public_encryption_key = db.Column(db.Text, nullable=False)  # RSA-OAEP public key PEM/JWK
    public_signing_key = db.Column(db.Text, nullable=False)     # RSA-PSS public key PEM/JWK
    fingerprint = db.Column(db.String(64), nullable=False, index=True) # SHA-256 fingerprint
    key_version = db.Column(db.Integer, default=1, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'public_encryption_key': self.public_encryption_key,
            'public_signing_key': self.public_signing_key,
            'fingerprint': self.fingerprint,
            'key_version': self.key_version,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Message(db.Model):
    __tablename__ = 'messages'

    id = db.Column(db.Integer, primary_key=True)
    sender_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    receiver_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    encrypted_subject = db.Column(db.Text, nullable=False)     # AES-GCM encrypted subject (base64)
    encrypted_body = db.Column(db.Text, nullable=False)        # AES-GCM encrypted body (base64)
    encrypted_aes_key = db.Column(db.Text, nullable=False)     # RSA-OAEP encrypted AES key (base64)
    nonce = db.Column(db.String(64), nullable=False)           # 96-bit AES-GCM IV (base64)
    auth_tag = db.Column(db.String(64), nullable=False)        # AES-GCM auth tag (base64)
    signature = db.Column(db.Text, nullable=False)             # RSA-PSS digital signature (base64)
    key_version = db.Column(db.Integer, default=1, nullable=False)
    sent_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    is_read = db.Column(db.Boolean, default=False, nullable=False)

    # Relationships
    attachments = db.relationship('Attachment', backref='message', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'sender_id': self.sender_id,
            'sender_email': self.sender.email if self.sender else None,
            'sender_name': self.sender.name if self.sender else None,
            'receiver_id': self.receiver_id,
            'receiver_email': self.receiver.email if self.receiver else None,
            'receiver_name': self.receiver.name if self.receiver else None,
            'encrypted_subject': self.encrypted_subject,
            'encrypted_body': self.encrypted_body,
            'encrypted_aes_key': self.encrypted_aes_key,
            'nonce': self.nonce,
            'auth_tag': self.auth_tag,
            'signature': self.signature,
            'key_version': self.key_version,
            'sent_at': self.sent_at.isoformat() if self.sent_at else None,
            'is_read': self.is_read,
            'attachment_count': len(self.attachments)
        }


class Attachment(db.Model):
    __tablename__ = 'attachments'

    id = db.Column(db.Integer, primary_key=True)
    message_id = db.Column(db.Integer, db.ForeignKey('messages.id', ondelete='CASCADE'), nullable=False, index=True)
    filename = db.Column(db.String(255), nullable=False)
    encrypted_file = db.Column(db.LargeBinary, nullable=False)
    nonce = db.Column(db.String(64), nullable=False)
    auth_tag = db.Column(db.String(64), nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'message_id': self.message_id,
            'filename': self.filename,
            'nonce': self.nonce,
            'auth_tag': self.auth_tag
        }


class SecurityLog(db.Model):
    __tablename__ = 'security_logs'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=True, index=True)
    action = db.Column(db.String(100), nullable=False)
    timestamp = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    status = db.Column(db.String(50), nullable=False) # 'SUCCESS', 'FAILED', 'WARNING', etc.
    details = db.Column(db.String(255), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'action': self.action,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'status': self.status,
            'details': self.details
        }

