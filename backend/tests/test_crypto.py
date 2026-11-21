import pytest
import os
from Crypto.PublicKey import RSA
from Crypto.Cipher import PKCS1_OAEP, AES
from Crypto.Signature import pss
from Crypto.Hash import SHA256

def test_aes_256_gcm_lifecycle():
    """Verify AES-256-GCM authenticated encryption and decryption"""
    key = os.urandom(32) # 256-bit key
    nonce = os.urandom(12) # 96-bit nonce
    plaintext = b"Top secret confidential email payload"

    cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
    ciphertext, tag = cipher.encrypt_and_digest(plaintext)

    # Decrypt with correct key and tag
    decipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
    recovered = decipher.decrypt_and_verify(ciphertext, tag)
    assert recovered == plaintext

def test_aes_gcm_tampered_ciphertext_fails():
    """Verify that tampering with any bit in the ciphertext causes authentication tag rejection"""
    key = os.urandom(32)
    nonce = os.urandom(12)
    plaintext = b"Sensitive message content"

    cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
    ciphertext, tag = cipher.encrypt_and_digest(plaintext)

    # Tamper with 1 byte in ciphertext
    tampered_ciphertext = bytearray(ciphertext)
    tampered_ciphertext[0] ^= 0x01 # flip lowest bit

    decipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
    with pytest.raises(ValueError, match="MAC check failed"):
        decipher.decrypt_and_verify(bytes(tampered_ciphertext), tag)

def test_aes_gcm_invalid_auth_tag_fails():
    """Verify that an altered authentication tag is immediately rejected"""
    key = os.urandom(32)
    nonce = os.urandom(12)
    plaintext = b"Authentic payload"

    cipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
    ciphertext, tag = cipher.encrypt_and_digest(plaintext)

    # Alter the tag
    tampered_tag = bytearray(tag)
    tampered_tag[0] ^= 0xFF

    decipher = AES.new(key, AES.MODE_GCM, nonce=nonce)
    with pytest.raises(ValueError, match="MAC check failed"):
        decipher.decrypt_and_verify(ciphertext, bytes(tampered_tag))

def test_rsa_oaep_hybrid_key_wrapping():
    """Verify RSA-OAEP encryption and decryption of an AES key"""
    rsa_key = RSA.generate(2048)
    public_key = rsa_key.publickey()

    aes_session_key = os.urandom(32) # 256 bits

    # Encrypt AES key with recipient's RSA-OAEP public key
    cipher_rsa = PKCS1_OAEP.new(public_key, hashAlgo=SHA256)
    enc_aes_key = cipher_rsa.encrypt(aes_session_key)

    # Decrypt AES key with recipient's private key
    decipher_rsa = PKCS1_OAEP.new(rsa_key, hashAlgo=SHA256)
    recovered_aes_key = decipher_rsa.decrypt(enc_aes_key)

    assert recovered_aes_key == aes_session_key

def test_rsa_oaep_wrong_private_key_fails():
    """Verify that attempting to decrypt with a different private key fails"""
    recipient_key = RSA.generate(2048)
    wrong_key = RSA.generate(2048)

    aes_key = os.urandom(32)
    cipher_rsa = PKCS1_OAEP.new(recipient_key.publickey(), hashAlgo=SHA256)
    enc_aes_key = cipher_rsa.encrypt(aes_key)

    decipher_wrong = PKCS1_OAEP.new(wrong_key, hashAlgo=SHA256)
    with pytest.raises(ValueError):
        decipher_wrong.decrypt(enc_aes_key)

def test_rsa_pss_digital_signature_verification():
    """Verify RSA-PSS digital signature creation, valid verification, and tamper detection"""
    sender_key = RSA.generate(2048)
    sender_pub = sender_key.publickey()

    message_digest = SHA256.new(b"Signed email envelope: ciphertext + nonce + authTag")
    signature = pss.new(sender_key).sign(message_digest)

    # Valid verification
    verifier = pss.new(sender_pub)
    verifier.verify(message_digest, signature) # Should not raise

    # Tampered message digest
    tampered_digest = SHA256.new(b"Tampered email envelope content")
    with pytest.raises((ValueError, TypeError)):
        verifier.verify(tampered_digest, signature)
