# SecureMail – System Architecture & Cryptographic Design

## 1. System Overview

SecureMail is built upon a **zero-trust, client-authoritative hybrid cryptographic architecture**. The system is composed of two primary boundaries:
1. **Trusted Execution Boundary (Client Browser)**: Where unencrypted plaintext, private asymmetric keys, symmetric session keys, and cryptographic operations reside.
2. **Untrusted Storage & Relay Boundary (Flask Server & Database)**: Where only ciphertext packages, public keys, cryptographic hashes, and delivery metadata reside.

```
+-----------------------------------------------------------------------------------------+
|                                TRUSTED CLIENT ENVIRONMENT                               |
|                                                                                         |
|   +---------------------------------------------------------------------------------+   |
|   |                        React Frontend Application (Vite)                       |   |
|   |   - Modern SaaS UI (Navy / White palette, Light & Dark mode)                    |   |
|   |   - Pages: Landing, Auth, Dashboard, Inbox, Sent, Compose, Details, Keys, Lab    |   |
|   +---------------------------------------------------------------------------------+   |
|                                         |                                               |
|                                         v                                               |
|   +---------------------------------------------------------------------------------+   |
|   |                    Web Crypto API Engine (window.crypto.subtle)                 |   |
|   |   - RSA-OAEP Key Pair Generation (2048/3072-bit, SHA-256)                      |   |
|   |   - RSA-PSS Key Pair Generation (2048/3072-bit, SHA-256)                       |   |
|   |   - AES-256-GCM Session Key & 96-bit Nonce Generation                          |   |
|   |   - Encrypted Private Key Export (PBKDF2 + AES-GCM password derivation)        |   |
|   |   - Digital Signature Generation & Verification                                 |   |
|   +---------------------------------------------------------------------------------+   |
+-----------------------------------------------------------------------------------------+
                                          |
                   HTTPS REST APIs (JSON with Base64 Envelopes)
                                          |
+-----------------------------------------------------------------------------------------+
|                               UNTRUSTED RELAY & STORAGE                                 |
|                                                                                         |
|   +---------------------------------------------------------------------------------+   |
|   |                            Flask Application Server                             |   |
|   |   - Authentication & Session Verification (Password Hashing: scrypt/bcrypt)     |   |
|   |   - Public Key Directory Service (/api/keys/public/:email)                      |   |
|   |   - Encrypted Message Queue & Dispatch (/api/messages)                          |   |
|   |   - Rate Limiting, Input Sanitization, Security Audit Logs                      |   |
|   +---------------------------------------------------------------------------------+   |
|                                         |                                               |
|                                         v                                               |
|   +---------------------------------------------------------------------------------+   |
|   |                       SQLAlchemy ORM + SQLite / PostgreSQL                      |   |
|   |   - Users, EncryptionKeys, Messages, Attachments, SecurityLogs                  |   |
|   |   - STRICT RULE: Plaintext and private keys NEVER hit database                  |   |
|   +---------------------------------------------------------------------------------+   |
+-----------------------------------------------------------------------------------------+
```

---

## 2. Cryptographic Protocols & Standards

### 2.1 Asymmetric Encryption: RSA-OAEP
- **Algorithm**: RSA Optimal Asymmetric Encryption Padding (OAEP)
- **Modulus Length**: 2048 or 3072 bits
- **Public Exponent**: \(e = 65537\) (\(2^{16} + 1\))
- **Hash Function**: SHA-256 (for both MGF1 mask generation and message digest)
- **Role**: Securely encapsulate and transmit the ephemeral 256-bit symmetric session key \(K\).

### 2.2 Symmetric Authenticated Encryption: AES-256-GCM
- **Algorithm**: Advanced Encryption Standard in Galois/Counter Mode (AES-GCM)
- **Key Length**: 256 bits (32 bytes)
- **Initialization Vector (Nonce)**: 96 bits (12 bytes), generated freshly from a cryptographically secure pseudo-random number generator (`crypto.getRandomValues`) for every single message.
- **Authentication Tag**: 128 bits (16 bytes). Guarantees both ciphertext integrity and source verification.
- **Role**: Bulk encryption of email subject lines, email bodies, and file attachments.

### 2.3 Digital Signatures: RSA-PSS
- **Algorithm**: RSA Probabilistic Signature Scheme (PSS)
- **Salt Length**: 32 bytes (matching SHA-256 output length)
- **Hash Function**: SHA-256
- **Role**: Assure non-repudiation and tamper-evidence. The sender signs the concatenation:
  \[
  \text{Payload} = \text{SHA256}(\text{ciphertext\_subject} \parallel \text{ciphertext\_body} \parallel \text{nonce} \parallel \text{recipient\_email})
  \]

### 2.4 Modular Arithmetic Foundation (Educational Lab)
The application includes an interactive laboratory demonstrating the mathematical basis of RSA:
1. Large prime number generation \(p\) and \(q\).
2. Modulus calculation: \(n = p \times q\).
3. Euler's Totient Function: \(\phi(n) = (p - 1)(q - 1)\).
4. Coprime public exponent selection: \(\gcd(e, \phi(n)) = 1\), where \(1 < e < \phi(n)\).
5. Modular multiplicative inverse calculation via Extended Euclidean Algorithm:
   \[
   d \equiv e^{-1} \pmod{\phi(n)} \iff (d \cdot e) \equiv 1 \pmod{\phi(n)}
   \]
6. Modular exponentiation for encryption and decryption:
   \[
   c \equiv m^e \pmod{n}, \quad m \equiv c^d \pmod{n}
   \]

---

## 3. Communication Sequences

### 3.1 Key Registration Flow
```
User -> Browser: Click "Generate Key Pair"
Browser (SubtleCrypto): Generate RSA-OAEP (2048-bit) + RSA-PSS (2048-bit)
Browser: Compute SHA-256 fingerprint = Hex(SHA-256(SPKI(Public_Key)))
Browser: Prompt user for Local Master Passphrase
Browser: Derives AES-KW key via PBKDF2(passphrase, salt, 100000 iter)
Browser: Encrypts Private Keys -> Local Encrypted Keyfile / IndexedDB
Browser -> Flask Server: POST /api/keys/generate { public_encryption_key, public_signing_key, fingerprint }
Flask Server: Validates key syntax, persists public keys in DB, logs security action
Flask Server -> Browser: 201 Created
```

### 3.2 Secure Message Transmission Flow
```
Sender -> Browser: Fill Recipient Email, Subject, Message Body
Sender -> Browser: Click "Encrypt & Send"
Browser -> Flask Server: GET /api/keys/public/<recipient_email>
Flask Server -> Browser: Return Recipient's RSA-OAEP Public Key
Browser: Verify fingerprint against known address book
Browser: Generate 256-bit random AES Key (K) + 96-bit Nonce
Browser: Encrypt Subject & Body with AES-256-GCM(K, Nonce) -> (Ciphertext, AuthTag)
Browser: Encrypt Session Key K with RSA-OAEP(Recipient_PubKey) -> Encrypted_AES_Key
Browser: Sign Envelope with RSA-PSS(Sender_PrivateKey) -> Signature
Browser -> Flask Server: POST /api/messages/send {
  recipient_email,
  encrypted_subject,
  encrypted_body,
  encrypted_aes_key,
  nonce,
  auth_tag,
  signature
}
Flask Server: Verify sender session, store encrypted record in DB
Flask Server -> Browser: 201 Message Queued & Dispatched
```

### 3.3 Secure Message Retrieval & Local Decryption Flow
```
Recipient -> Browser: Open Message Details view
Browser -> Flask Server: GET /api/messages/<id>
Flask Server -> Browser: Return encrypted envelope + Sender's RSA-PSS Public Key
Browser: Prompt for local key passphrase (if not in active memory session)
Browser: Decrypt Encrypted_AES_Key using Recipient's RSA-OAEP Private Key -> K
Browser: Decrypt Ciphertext with AES-256-GCM(K, Nonce, AuthTag)
Browser: If AuthTag mismatch -> throw IntegrityAlert("Ciphertext tampered or corrupted!")
Browser: Verify Signature using Sender's RSA-PSS Public Key
Browser: If Signature valid -> Display green verified badge + decrypted plaintext
```

---

## 4. Error Handling & Threat Mitigation

| Threat Vector | Mitigation Strategy |
|---|---|
| **Eavesdropping on Network** | TLS 1.3 in transport; E2E encryption ensures data is ciphertext even if TLS is terminated. |
| **Database Compromise** | Zero-knowledge storage: database contains no plaintexts, no private keys, and no master passphrases. |
| **Ciphertext Bit-Flipping** | AES-GCM Galois field polynomial MAC (Authentication Tag) immediately detects any bit modifications. |
| **Replay Attacks** | Unique 96-bit nonces, timestamps, and signed recipient headers prevent message replaying. |
| **Public Key Substitution (MITM)** | SHA-256 fingerprints displayed in UI; future verification fingerprints stored in local identity cache. |
| **Brute Force on Passphrases** | PBKDF2 with HMAC-SHA-256 and \(\ge 100,000\) iterations for local private key export. |
