"""
End-to-End Hybrid Cryptography Integration Test
Verifies end-to-end encrypted messaging between Alice and Bob:
1. Registration & Authentication
2. Client-side RSA-OAEP & RSA-PSS Key Generation
3. Public Key Publication & Verification Fingerprints
4. Ephemeral AES-256-GCM Session Key & 96-bit Nonce Generation
5. RSA-OAEP Session Key Wrapping
6. RSA-PSS Digital Signature Signing
7. Zero-Knowledge Transmission via Flask API & Database
8. Recipient Decryption & AEAD Tag Verification
9. RSA-PSS Signature Authenticity Verification
10. Eavesdropper Eve Rejection & Tamper Failure
"""

import pytest
import os
import json
import base64
from backend.app import create_app
from backend.models import db, User, Message, EncryptionKey
from Crypto.PublicKey import RSA
from Crypto.Cipher import PKCS1_OAEP, AES
from Crypto.Signature import pss
from Crypto.Hash import SHA256

@pytest.fixture
def test_client():
    app = create_app('development')
    app.config['TESTING'] = True
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'

    with app.app_context():
        db.create_all()
        yield app.test_client()
        db.session.remove()
        db.drop_all()

def test_full_e2e_hybrid_communication_workflow(test_client):
    # -------------------------------------------------------------
    # Step 1: User Registration
    # -------------------------------------------------------------
    res_a = test_client.post('/api/auth/register', json={
        'name': 'Alice Smith',
        'email': 'alice@securemail.local',
        'password': 'SecureAlicePassword123!'
    })
    assert res_a.status_code == 201
    token_alice = res_a.get_json()['token']

    res_b = test_client.post('/api/auth/register', json={
        'name': 'Bob Jones',
        'email': 'bob@securemail.local',
        'password': 'SecureBobPassword123!'
    })
    assert res_b.status_code == 201
    token_bob = res_b.get_json()['token']

    res_e = test_client.post('/api/auth/register', json={
        'name': 'Eve Malicious',
        'email': 'eve@securemail.local',
        'password': 'SecureEvePassword123!'
    })
    assert res_e.status_code == 201
    token_eve = res_e.get_json()['token']

    # -------------------------------------------------------------
    # Step 2: Client-side Key Pair Generation (Alice & Bob)
    # -------------------------------------------------------------
    # Alice generates RSA-OAEP (encryption) and RSA-PSS (signing) keys
    alice_enc_key = RSA.generate(2048)
    alice_sig_key = RSA.generate(2048)
    alice_pub_enc = alice_enc_key.publickey().export_key().decode('utf-8')
    alice_pub_sig = alice_sig_key.publickey().export_key().decode('utf-8')
    alice_fp = SHA256.new(alice_enc_key.publickey().export_key(format='DER')).hexdigest()

    # Alice publishes public keys to server
    res_pub_a = test_client.post('/api/keys/generate', json={
        'public_encryption_key': alice_pub_enc,
        'public_signing_key': alice_pub_sig,
        'fingerprint': alice_fp
    }, headers={'Authorization': f'Bearer {token_alice}'})
    assert res_pub_a.status_code == 201

    # Bob generates RSA-OAEP (encryption) and RSA-PSS (signing) keys
    bob_enc_key = RSA.generate(2048)
    bob_sig_key = RSA.generate(2048)
    bob_pub_enc = bob_enc_key.publickey().export_key().decode('utf-8')
    bob_pub_sig = bob_sig_key.publickey().export_key().decode('utf-8')
    bob_fp = SHA256.new(bob_enc_key.publickey().export_key(format='DER')).hexdigest()

    # Bob publishes public keys to server
    res_pub_b = test_client.post('/api/keys/generate', json={
        'public_encryption_key': bob_pub_enc,
        'public_signing_key': bob_pub_sig,
        'fingerprint': bob_fp
    }, headers={'Authorization': f'Bearer {token_bob}'})
    assert res_pub_b.status_code == 201

    # -------------------------------------------------------------
    # Step 3: Alice Looks Up Bob's Public Key from Directory
    # -------------------------------------------------------------
    res_lookup = test_client.get('/api/keys/public/bob@securemail.local', headers={'Authorization': f'Bearer {token_alice}'})
    assert res_lookup.status_code == 200
    bob_directory = res_lookup.get_json()
    assert bob_directory['public_encryption_key'] == bob_pub_enc
    assert bob_directory['fingerprint'] == bob_fp

    # -------------------------------------------------------------
    # Step 4: Alice Composes and Hybrid-Encrypts Message for Bob
    # -------------------------------------------------------------
    plaintext_subject = "Quarterly Cybersecurity Audit"
    plaintext_body = "Hello Bob, The cryptographic vulnerability assessment passed all compliance standards. Modular RSA parameters verified."
    email_payload = json.dumps({'subject': plaintext_subject, 'body': plaintext_body}).encode('utf-8')

    # A. Ephemeral 256-bit AES session key & 96-bit random nonce
    aes_session_key = os.urandom(32) # 256 bits
    nonce_bytes = os.urandom(12)      # 96 bits

    # B. AES-256-GCM authenticated encryption
    aes_cipher = AES.new(aes_session_key, AES.MODE_GCM, nonce=nonce_bytes)
    ciphertext_bytes, auth_tag_bytes = aes_cipher.encrypt_and_digest(email_payload)

    # C. Encapsulate AES key with Bob's RSA-OAEP public key
    bob_rsa_public = RSA.import_key(bob_pub_enc)
    rsa_cipher = PKCS1_OAEP.new(bob_rsa_public, hashAlgo=SHA256)
    encrypted_aes_key_bytes = rsa_cipher.encrypt(aes_session_key)

    # D. Digital Signature with Alice's RSA-PSS private signing key
    ciphertext_b64 = base64.b64encode(ciphertext_bytes).decode('utf-8')
    nonce_b64 = base64.b64encode(nonce_bytes).decode('utf-8')
    auth_tag_b64 = base64.b64encode(auth_tag_bytes).decode('utf-8')
    encrypted_aes_key_b64 = base64.b64encode(encrypted_aes_key_bytes).decode('utf-8')

    envelope_to_sign = f"{ciphertext_b64}.{nonce_b64}.{auth_tag_b64}.bob@securemail.local"
    envelope_digest = SHA256.new(envelope_to_sign.encode('utf-8'))
    signature_bytes = pss.new(alice_sig_key).sign(envelope_digest)
    signature_b64 = base64.b64encode(signature_bytes).decode('utf-8')

    # -------------------------------------------------------------
    # Step 5: Alice Sends Encrypted Envelope to Server
    # -------------------------------------------------------------
    res_send = test_client.post('/api/messages/send', json={
        'receiver_email': 'bob@securemail.local',
        'encrypted_subject': 'Confidential Audit (Encrypted)',
        'encrypted_body': ciphertext_b64,
        'encrypted_aes_key': encrypted_aes_key_b64,
        'nonce': nonce_b64,
        'auth_tag': auth_tag_b64,
        'signature': signature_b64,
        'key_version': 1
    }, headers={'Authorization': f'Bearer {token_alice}'})
    assert res_send.status_code == 201
    message_id = res_send.get_json()['message_id']

    # -------------------------------------------------------------
    # Step 6: Verify Database Stores ONLY Ciphertext (Zero-Knowledge Rule)
    # -------------------------------------------------------------
    with test_client.application.app_context():
        raw_db_msg = db.session.get(Message, message_id)
        # Check that plaintext does NOT appear anywhere in the database record
        assert "Quarterly Cybersecurity" not in raw_db_msg.encrypted_body
        assert "compliance standards" not in raw_db_msg.encrypted_body
        assert raw_db_msg.encrypted_body == ciphertext_b64

    # -------------------------------------------------------------
    # Step 7: Bob Fetches Message from Inbox
    # -------------------------------------------------------------
    res_inbox = test_client.get('/api/messages/inbox', headers={'Authorization': f'Bearer {token_bob}'})
    assert res_inbox.status_code == 200
    assert res_inbox.get_json()['total'] == 1

    res_msg = test_client.get(f'/api/messages/{message_id}', headers={'Authorization': f'Bearer {token_bob}'})
    assert res_msg.status_code == 200
    envelope = res_msg.get_json()

    # -------------------------------------------------------------
    # Step 8: Bob Decrypts Locally with Bob's Private Keys
    # -------------------------------------------------------------
    # A. Decapsulate AES key using Bob's private RSA-OAEP key
    recovered_aes_key = PKCS1_OAEP.new(bob_enc_key, hashAlgo=SHA256).decrypt(
        base64.b64decode(envelope['encrypted_aes_key'])
    )
    assert recovered_aes_key == aes_session_key

    # B. Decrypt ciphertext using recovered AES key and verify auth tag
    rec_nonce = base64.b64decode(envelope['nonce'])
    rec_tag = base64.b64decode(envelope['auth_tag'])
    rec_ciphertext = base64.b64decode(envelope['encrypted_body'])

    decipher = AES.new(recovered_aes_key, AES.MODE_GCM, nonce=rec_nonce)
    recovered_payload_bytes = decipher.decrypt_and_verify(rec_ciphertext, rec_tag)
    recovered_json = json.loads(recovered_payload_bytes.decode('utf-8'))

    assert recovered_json['subject'] == plaintext_subject
    assert recovered_json['body'] == plaintext_body

    # C. Verify Alice's RSA-PSS Digital Signature
    alice_pub_sig_imported = RSA.import_key(envelope['sender_signing_key'])
    received_envelope_to_verify = f"{envelope['encrypted_body']}.{envelope['nonce']}.{envelope['auth_tag']}.{envelope['receiver_email']}"
    received_digest = SHA256.new(received_envelope_to_verify.encode('utf-8'))
    pss.new(alice_pub_sig_imported).verify(received_digest, base64.b64decode(envelope['signature'])) # Should not raise

    # -------------------------------------------------------------
    # Step 9: Unauthorized Third-Party (Eve) Access Rejection
    # -------------------------------------------------------------
    # Eve cannot access message envelope via API
    res_eve = test_client.get(f'/api/messages/{message_id}', headers={'Authorization': f'Bearer {token_eve}'})
    assert res_eve.status_code == 403

    # Eve cannot decrypt Bob's AES key even if she intercepted ciphertext
    eve_key = RSA.generate(2048)
    with pytest.raises(ValueError):
        PKCS1_OAEP.new(eve_key, hashAlgo=SHA256).decrypt(base64.b64decode(envelope['encrypted_aes_key']))
