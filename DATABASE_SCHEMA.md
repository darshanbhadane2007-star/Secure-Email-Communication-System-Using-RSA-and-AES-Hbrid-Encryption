# SecureMail – Database Schema & Entity Relationships

## 1. Overview
SecureMail utilizes an SQL database architecture (SQLite for local development and PostgreSQL for production environments) managed through SQLAlchemy ORM.

### Invariant Security Rules
- **Rule 1 (Zero Plaintext)**: The database MUST NOT store plaintext email subjects, email bodies, or attachment payloads.
- **Rule 2 (Zero Private Keys)**: Under no circumstances are private cryptographic keys stored in the database. Only public encryption and signing keys are retained for directory distribution.
- **Rule 3 (Authentication Tag Integrity)**: The GCM authentication tag and nonce must be paired with every encrypted payload to ensure cryptographic verification before decryption.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ENCRYPTION_KEYS : "publishes"
    USERS ||--o{ MESSAGES : "sends"
    USERS ||--o{ MESSAGES : "receives"
    USERS ||--o{ SECURITY_LOGS : "triggers"
    MESSAGES ||--o{ ATTACHMENTS : "contains"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        datetime created_at
    }

    ENCRYPTION_KEYS {
        int id PK
        int user_id FK
        text public_encryption_key
        text public_signing_key
        string fingerprint UK
        int key_version
        datetime created_at
    }

    MESSAGES {
        int id PK
        int sender_id FK
        int receiver_id FK
        text encrypted_subject
        text encrypted_body
        text encrypted_aes_key
        string nonce
        string auth_tag
        text signature
        int key_version
        datetime sent_at
        boolean is_read
    }

    ATTACHMENTS {
        int id PK
        int message_id FK
        string filename
        blob encrypted_file
        string nonce
        string auth_tag
    }

    SECURITY_LOGS {
        int id PK
        int user_id FK
        string action
        datetime timestamp
        string status
        string details
    }
```

---

## 3. Data Dictionary

### 3.1 Table: `users`
Stores user profile credentials and access control accounts.

| Column | Type | Nullable | Constraints | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Primary Key, Auto-increment | Unique user identifier |
| `name` | `VARCHAR(120)` | No | None | User's full display name |
| `email` | `VARCHAR(120)` | No | Unique, Indexed | User's email address and login username |
| `password_hash` | `VARCHAR(256)` | No | None | Salted password hash (Werkzeug scrypt / pbkdf2) |
| `created_at` | `DATETIME` | No | Default: UTC Now | Account registration timestamp |

---

### 3.2 Table: `encryption_keys`
Stores published RSA public keys for key directory lookup by other participants.

| Column | Type | Nullable | Constraints | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Primary Key, Auto-increment | Unique key record identifier |
| `user_id` | `INTEGER` | No | Foreign Key (`users.id`), Indexed | Owner of the public key pair |
| `public_encryption_key` | `TEXT` | No | None | RSA-OAEP Public Key (SPKI PEM format or JWK) |
| `public_signing_key` | `TEXT` | No | None | RSA-PSS Public Key (SPKI PEM format or JWK) |
| `fingerprint` | `VARCHAR(64)` | No | Indexed | SHA-256 hex fingerprint of the public encryption key |
| `key_version` | `INTEGER` | No | Default: 1 | Key rotation version counter |
| `created_at` | `DATETIME` | No | Default: UTC Now | Key publication timestamp |

---

### 3.3 Table: `messages`
Stores the encrypted envelopes containing ciphertext, encrypted AES keys, nonces, and digital signatures.

| Column | Type | Nullable | Constraints | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Primary Key, Auto-increment | Unique message envelope identifier |
| `sender_id` | `INTEGER` | No | Foreign Key (`users.id`), Indexed | ID of the sending user |
| `receiver_id` | `INTEGER` | No | Foreign Key (`users.id`), Indexed | ID of the receiving user |
| `encrypted_subject` | `TEXT` | No | None | Base64-encoded AES-256-GCM ciphertext of subject |
| `encrypted_body` | `TEXT` | No | None | Base64-encoded AES-256-GCM ciphertext of body |
| `encrypted_aes_key` | `TEXT` | No | None | Base64-encoded RSA-OAEP encrypted 256-bit AES key |
| `nonce` | `VARCHAR(64)` | No | None | Base64-encoded 96-bit AES-GCM initialization vector |
| `auth_tag` | `VARCHAR(64)` | No | None | Base64-encoded 128-bit AES-GCM authentication tag |
| `signature` | `TEXT` | No | None | Base64-encoded RSA-PSS digital signature |
| `key_version` | `INTEGER` | No | Default: 1 | Recipient key version used during encryption |
| `sent_at` | `DATETIME` | No | Default: UTC Now | Message dispatch timestamp |
| `is_read` | `BOOLEAN` | No | Default: `FALSE` | Read/unread status flag |

---

### 3.4 Table: `attachments`
Stores encrypted file attachments associated with messages.

| Column | Type | Nullable | Constraints | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Primary Key, Auto-increment | Unique attachment identifier |
| `message_id` | `INTEGER` | No | Foreign Key (`messages.id`, CASCADE), Indexed | Parent message envelope |
| `filename` | `VARCHAR(255)` | No | None | File display name |
| `encrypted_file` | `BLOB` | No | None | AES-256-GCM encrypted binary payload |
| `nonce` | `VARCHAR(64)` | No | None | Dedicated 96-bit AES-GCM nonce for file |
| `auth_tag` | `VARCHAR(64)` | No | None | 128-bit AES-GCM authentication tag for file |

---

### 3.5 Table: `security_logs`
Audit trails of security-relevant events (logins, key generation, key rotations, signature failures).

| Column | Type | Nullable | Constraints | Description |
|---|---|---|---|---|
| `id` | `INTEGER` | No | Primary Key, Auto-increment | Unique audit log entry identifier |
| `user_id` | `INTEGER` | Yes | Foreign Key (`users.id`, CASCADE), Indexed | Associated user (nullable for failed login) |
| `action` | `VARCHAR(100)` | No | None | Action identifier (e.g., `KEY_ROTATION`, `AUTH_LOGIN`) |
| `timestamp` | `DATETIME` | No | Default: UTC Now | Event timestamp |
| `status` | `VARCHAR(50)` | No | None | Outcome: `SUCCESS`, `FAILED`, `ALERT` |
| `details` | `VARCHAR(255)` | Yes | None | Human-readable audit description |
