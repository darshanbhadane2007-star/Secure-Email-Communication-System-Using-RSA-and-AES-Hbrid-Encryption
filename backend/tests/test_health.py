import pytest
import json
from backend.app import create_app
from backend.models import db, User, EncryptionKey, Message, Attachment, SecurityLog

@pytest.fixture
def client():
    app = create_app('development')
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'

    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()

def test_health_check(client):
    """Test that the /api/health endpoint returns 200 OK and valid health metrics"""
    response = client.get('/api/health')
    assert response.status_code == 200

    data = json.loads(response.data)
    assert data['status'] == 'healthy'
    assert data['database'] == 'connected'
    assert 'cryptography' in data
    assert data['cryptography']['symmetric'] == 'AES-256-GCM'
    assert 'RSA-OAEP' in data['cryptography']['asymmetric']
    assert 'RSA-PSS' in data['cryptography']['signature']

def test_database_tables_exist(client):
    """Verify that all core tables can be queried and are initialized properly"""
    # Verify User model
    assert User.query.count() == 0
    # Verify EncryptionKey model
    assert EncryptionKey.query.count() == 0
    # Verify Message model
    assert Message.query.count() == 0
    # Verify Attachment model
    assert Attachment.query.count() == 0
    # Verify SecurityLog model
    assert SecurityLog.query.count() == 0

def test_404_handler(client):
    """Test that unknown endpoints return structured JSON 404"""
    response = client.get('/api/non-existent-endpoint')
    assert response.status_code == 404
    data = json.loads(response.data)
    assert data['status'] == 404
    assert 'error' in data
