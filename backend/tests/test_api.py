import pytest
import json
from backend.app import create_app
from backend.models import db, User, EncryptionKey, Message, SecurityLog

@pytest.fixture
def client():
    app = create_app('development')
    assert app.config['SQLALCHEMY_DATABASE_URI'] == 'sqlite:///:memory:', 'Use an isolated in-memory DATABASE_URL'
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'

    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()

def register_user(client, name, email, password):
    return client.post('/api/auth/register', json={
        'name': name,
        'email': email,
        'password': password
    })

def login_user(client, email, password):
    return client.post('/api/auth/login', json={
        'email': email,
        'password': password
    })

def auth_headers(token):
    return {'Authorization': f'Bearer {token}'}

def test_user_registration_and_login(client):
    """Test user registration, duplicate prevention, and login flow"""
    # 1. Register Alice
    res = register_user(client, "Alice Smith", "alice@example.com", "Password123!")
    assert res.status_code == 201
    data = res.get_json()
    assert 'token' in data
    assert data['user']['email'] == "alice@example.com"

    # 2. Prevent duplicate registration
    res_dup = register_user(client, "Alice Fake", "alice@example.com", "Password123!")
    assert res_dup.status_code == 409

    # 3. Login with correct password
    res_login = login_user(client, "alice@example.com", "Password123!")
    assert res_login.status_code == 200
    assert 'token' in res_login.get_json()

    # 4. Login with wrong password
    res_bad = login_user(client, "alice@example.com", "WrongPassword!")
    assert res_bad.status_code == 401

def test_key_publishing_and_lookup(client):
    """Test registering public keys, lookup, and key rotation"""
    # Register Alice
    res_a = register_user(client, "Alice Smith", "alice@example.com", "Password123!")
    token_a = res_a.get_json()['token']

    # Publish Alice's Public Keys
    pub_enc = "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA...\n-----END PUBLIC KEY-----"
    pub_sig = "-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEB...\n-----END PUBLIC KEY-----"
    fingerprint = "E3:B0:C4:42:98:FC:1C:14:9A:FB:F4:C8:99:6F:B9:24:27:AE:41:E4:64:9B:93:4C:A4:95:99:1B:78:52:B8:55"

    res_key = client.post('/api/keys/generate', json={
        'public_encryption_key': pub_enc,
        'public_signing_key': pub_sig,
        'fingerprint': fingerprint
    }, headers=auth_headers(token_a))
    assert res_key.status_code == 201

    # Register Bob
    res_b = register_user(client, "Bob Jones", "bob@example.com", "Password123!")
    token_b = res_b.get_json()['token']

    # Bob looks up Alice's public key
    res_lookup = client.get('/api/keys/public/alice@example.com', headers=auth_headers(token_b))
    assert res_lookup.status_code == 200
    lookup_data = res_lookup.get_json()
    assert lookup_data['public_encryption_key'] == pub_enc
    assert lookup_data['fingerprint'] == fingerprint
    assert lookup_data['key_version'] == 1

def test_encrypted_message_lifecycle_and_authorization(client):
    """Test sending encrypted message, inbox/sent delivery, and unauthorized access rejection"""
    # 1. Setup Alice
    res_a = register_user(client, "Alice", "alice@example.com", "Password123!")
    token_a = res_a.get_json()['token']
    client.post('/api/keys/generate', json={
        'public_encryption_key': 'KEY_ENC_ALICE',
        'public_signing_key': 'KEY_SIG_ALICE',
        'fingerprint': 'FP_ALICE'
    }, headers=auth_headers(token_a))

    # 2. Setup Bob
    res_b = register_user(client, "Bob", "bob@example.com", "Password123!")
    token_b = res_b.get_json()['token']
    client.post('/api/keys/generate', json={
        'public_encryption_key': 'KEY_ENC_BOB',
        'public_signing_key': 'KEY_SIG_BOB',
        'fingerprint': 'FP_BOB'
    }, headers=auth_headers(token_b))

    # 3. Setup Eve (Unauthorized third party)
    res_e = register_user(client, "Eve", "eve@example.com", "Password123!")
    token_e = res_e.get_json()['token']

    # 4. Alice sends encrypted message to Bob
    envelope = {
        'receiver_email': 'bob@example.com',
        'encrypted_subject': 'ENCRYPTED_SUBJECT_BASE64==',
        'encrypted_body': 'ENCRYPTED_BODY_BASE64==',
        'encrypted_aes_key': 'ENCRYPTED_AES_KEY_BASE64==',
        'nonce': '96BIT_NONCE_BASE64==',
        'auth_tag': '128BIT_TAG_BASE64==',
        'signature': 'RSA_PSS_SIGNATURE_BASE64==',
        'key_version': 1
    }
    res_send = client.post('/api/messages/send', json=envelope, headers=auth_headers(token_a))
    assert res_send.status_code == 201
    msg_id = res_send.get_json()['message_id']

    # 5. Bob checks inbox
    res_inbox = client.get('/api/messages/inbox', headers=auth_headers(token_b))
    assert res_inbox.status_code == 200
    inbox_data = res_inbox.get_json()
    assert inbox_data['total'] == 1
    assert inbox_data['messages'][0]['id'] == msg_id
    assert inbox_data['messages'][0]['sender_email'] == 'alice@example.com'

    # Rotating the sender's keys must preserve verification of existing mail.
    assert client.post('/api/keys/generate', json={
        'public_encryption_key': 'KEY_ENC_ALICE_2',
        'public_signing_key': 'KEY_SIG_ALICE_2',
        'fingerprint': 'FP_ALICE_2'
    }, headers=auth_headers(token_a)).status_code == 201
    stale = dict(envelope, sender_fingerprint='FP_ALICE')
    assert client.post('/api/messages/send', json=stale, headers=auth_headers(token_a)).status_code == 409

    # 6. Bob reads message detail
    res_detail = client.get(f'/api/messages/{msg_id}', headers=auth_headers(token_b))
    assert res_detail.status_code == 200
    assert res_detail.get_json()['sender_signing_key'] == 'KEY_SIG_ALICE'

    # 7. CRITICAL SECURITY TEST: Eve tries to read Alice & Bob's message -> 403 Forbidden
    res_eve = client.get(f'/api/messages/{msg_id}', headers=auth_headers(token_e))
    assert res_eve.status_code == 403
    assert 'Access denied' in res_eve.get_json()['error']

def test_modular_arithmetic_endpoints(client):
    """Test SymPy-backed Modular Arithmetic calculations for RSA lab"""
    # 1. Valid primes calculation
    res_calc = client.post('/api/math/calculate', json={
        'p': 61,
        'q': 53,
        'e': 17
    })
    assert res_calc.status_code == 200
    data = res_calc.get_json()
    assert data['n'] == 3233 # 61 * 53
    assert data['phi'] == 3120 # 60 * 52
    assert data['d'] == 2753 # 17^-1 mod 3120
    assert (data['d'] * 17) % 3120 == 1

    # 2. Reject non-prime
    res_nonprime = client.post('/api/math/calculate', json={
        'p': 60, # Not prime!
        'q': 53
    })
    assert res_nonprime.status_code == 400

    # 3. RSA simulation
    res_sim = client.post('/api/math/simulate', json={
        'p': 61,
        'q': 53,
        'n': 3233,
        'e': 17,
        'd': 2753,
        'message': 65 # 'A'
    })
    assert res_sim.status_code == 200
    sim_data = res_sim.get_json()
    assert sim_data['results'][0]['original_m'] == 65
    assert sim_data['results'][0]['decrypted_m'] == 65
    assert sim_data['results'][0]['verified'] is True



def test_session_revocation(client):
    first = register_user(client, 'Alice', 'alice@example.com', 'Password123!').json['token']
    second = login_user(client, 'alice@example.com', 'Password123!').json['token']
    assert client.post('/api/auth/logout', headers=auth_headers(first)).status_code == 200
    assert client.get('/api/auth/me', headers=auth_headers(first)).status_code == 401
    response = client.get('/api/auth/me', headers=auth_headers(second))
    assert response.status_code == 200
    assert response.headers['Cache-Control'] == 'no-store'


def test_invalid_field_types(client):
    assert client.post('/api/auth/register', json=['bad']).status_code == 400
    assert client.post('/api/keys/generate', json={'fingerprint': {}}).status_code == 400
    assert client.post('/api/messages/send', json={'key_version': True}).status_code == 400
    assert client.post('/api/messages/send', json={'encrypted_body': 'a' * 200001}).status_code == 413
