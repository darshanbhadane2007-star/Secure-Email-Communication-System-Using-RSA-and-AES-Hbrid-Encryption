# SecureMail – Project Plan & Implementation Roadmap

## 1. Project Overview & Objective

**SecureMail** is an enterprise-grade, end-to-end encrypted (E2EE) email communication web application designed to demonstrate the practical application of Modular Arithmetic and Hybrid Cryptography (**RSA-OAEP + AES-256-GCM + RSA-PSS**).

### Core Problem Solved
Traditional email systems transmit messages in plaintext across intermediary mail servers, leaving sensitive correspondence vulnerable to eavesdropping, data breaches, and unauthorized server-side inspection. SecureMail treats the backend server and database as completely untrusted storage relays:
- Email plaintext **never** leaves the client browser unencrypted.
- Private encryption and signing keys are generated client-side via the browser's native **Web Crypto API** and **never** transmitted to the server.
- The server stores only ciphertext envelopes, public keys, and cryptographic metadata (nonces, authentication tags, digital signatures).

---

## 2. Cryptographic Architecture

```
                               HYBRID ENCRYPTION FLOW
                               
 [ Sender Browser ]                                          [ Recipient Browser ]
  1. Generate random 256-bit AES key (K)
  2. Generate unique 96-bit Nonce (IV)
  3. Encrypt Subject & Body with AES-256-GCM(K, IV)
     -> Ciphertext + 128-bit Auth Tag
  4. Fetch Recipient RSA-OAEP Public Key (2048/3072-bit)
  5. Encrypt AES Key: RSA-OAEP-SHA256(Recipient_Pub, K)
  6. Sign Envelope: RSA-PSS-SHA256(Sender_Priv, Ciphertext + Nonce)
  7. Transmit Encrypted Package -------------------------> Store in DB
                                                            |
                                                            v
                                                  1. Fetch Encrypted Package
                                                  2. Decrypt AES Key using Local RSA-OAEP Private Key
                                                  3. Decrypt Subject & Body with AES-256-GCM
                                                  4. Verify GCM Auth Tag (Integrity & Authenticity)
                                                  5. Verify Sender's RSA-PSS Digital Signature
                                                  6. Display Verified Plaintext
```

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide React, Axios, React Router DOM v6 |
| **Client Cryptography** | Browser Native Web Crypto API (SubtleCrypto: RSA-OAEP, AES-GCM, RSA-PSS, SHA-256) |
| **Backend** | Python 3.13, Flask 3.1, Flask-SQLAlchemy 3.1, Flask-CORS 5.0 |
| **Python Cryptography** | PyCryptodome 3.21 (unit tests & server-side validation), SymPy 1.13 (Modular Lab math) |
| **Database** | SQLite 3 (Development), PostgreSQL-compatible SQLAlchemy ORM |
| **Testing** | Pytest, Web Crypto automated test suites |

---

## 4. Phase-by-Phase Roadmap

| Phase | Description | Deliverables | Status |
|---|---|---|---|
| **Phase 1** | **Project Setup & Architecture** | Project skeleton, React + Vite + Tailwind, Flask backend, SQLite DB, health API, core specs (`PROJECT_PLAN.md`, `SYSTEM_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `README.md`) | **Completed & Verified** ✅ |
| **Phase 2** | **Frontend Design & Routing** | Proton Mail/Gmail-inspired UI, 12 complete responsive views, Navy/White theme, dark/light mode toggle, Lucide icons, accessible state flows | **Completed & Verified** ✅ |
| **Phase 3** | **Flask Backend & Database** | SQLAlchemy models, RESTful endpoints (`/api/auth`, `/api/messages`, `/api/keys`, `/api/security`, `/api/math`), input validation, CORS, error handlers | **Completed & Verified** ✅ |
| **Phase 4** | **Secure Cryptographic Engine** | Client-side Web Crypto module: RSA-OAEP keygen, AES-256-GCM encrypt/decrypt, RSA-PSS signing/verifying, key fingerprints, passphrase-encrypted backup | **Completed & Verified** ✅ |
| **Phase 5** | **End-to-End Email Communication** | Full frontend-backend integration: Compose, public key retrieval, encrypted envelope dispatch, inbox listing, local client decryption, signature verification | **Completed & Verified** ✅ |
| **Phase 6** | **Security Hardening & Testing** | 14 automated pytest cases, cryptographic tamper verification, invalid tag rejection, unauthorized access checks, deployment guides | **Completed & Verified** ✅ |

---

## 5. Security Principles & Threat Model

1. **Zero-Knowledge Backend**: The server cannot read any message content or decrypt attachments.
2. **Authenticated Encryption (AEAD)**: AES-256-GCM guarantees both confidentiality and ciphertext integrity. Any modified byte fails tag verification.
3. **Non-repudiation & Authenticity**: RSA-PSS digital signatures ensure messages cannot be forged or altered in transit.
4. **Key Substitution Defense**: SHA-256 key fingerprints are calculated and displayed for user verification.
5. **Nonce Freshness**: Every message uses a cryptographically secure pseudo-random 96-bit nonce; nonces are never reused.
