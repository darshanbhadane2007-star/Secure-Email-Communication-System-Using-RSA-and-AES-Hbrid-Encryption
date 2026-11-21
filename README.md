# SecureMail 🔐
### Secure Email Communication System Using RSA & AES Hybrid Encryption

SecureMail is a secure, end-to-end encrypted (E2EE) web email communication platform inspired by Proton Mail and Gmail. It combines **client-side Web Crypto API operations** with an untrusted Python Flask relay server and SQLite database, demonstrating practical applications of **Modular Arithmetic and RSA Cryptography**.

---

## 🌟 Key Features

- **Hybrid Encryption**:
  - Bulk email contents encrypted with **AES-256-GCM** using unique 96-bit nonces.
  - Ephemeral AES session keys encrypted with recipient's **RSA-OAEP-2048/3072** public key using SHA-256.
- **Digital Signatures & Authenticity**:
  - Sender digitally signs the message envelope using **RSA-PSS (SHA-256)**.
  - Prevents tampering, replay attacks, and sender repudiation.
- **Zero-Knowledge Backend**:
  - Message plaintext and private keys **never** leave the client browser unencrypted.
  - The database only ever holds ciphertext, public keys, and cryptographic metadata.
- **Public Key Directory & Fingerprints**:
  - Transparent public key discovery via SHA-256 fingerprints to defend against key substitution attacks.
- **Interactive Modular Arithmetic Lab**:
  - Step-by-step exploration of prime selection ($p, q$), modulus calculation ($n = p \times q$), Euler's totient ($\phi(n)$), public exponent ($e$), and modular multiplicative inverse ($d$).
- **Modern Responsive SaaS UI**:
  - Proton Mail & Gmail-inspired clean aesthetic.
  - Built with React, Vite, Tailwind CSS, Lucide icons, with full light & dark mode support.

---

## 🏗️ Architecture

```
[ Sender Browser ]                                          [ Recipient Browser ]
       |                                                             ^
       | 1. Generate AES-256-GCM Key (K) + 96-bit Nonce              | 1. Fetch Encrypted Envelope
       | 2. Encrypt Subject & Body with AES-GCM                      | 2. Decrypt AES Key using Local RSA Private Key
       | 3. Encrypt AES Key with Recipient's RSA-OAEP Public Key     | 3. Decrypt Subject & Body with AES-GCM
       | 4. Sign Message with Sender's RSA-PSS Private Key           | 4. Verify GCM Tag & RSA-PSS Signature
       v                                                             |
+-------------------------------------------------------------------------+
|                  Untrusted Flask Server & Database Relay                |
|           (Stores ONLY Ciphertext, Public Keys, Nonces, Signatures)      |
+-------------------------------------------------------------------------+
```

---

## 📂 Project Structure

```
Email_Cryptography/
├── backend/
│   ├── app.py                # Flask main application & health check
│   ├── config/               # App configuration & environment loading
│   ├── models/               # SQLAlchemy models (User, Key, Message, Attachment, Log)
│   ├── routes/               # API blueprints (auth, keys, messages, security)
│   ├── crypto/               # Python crypto utilities & test verifications
│   ├── middleware/           # Auth token & security middleware
│   ├── tests/                # Automated pytest suite
│   ├── requirements.txt      # Python dependencies
│   └── securemail.db         # SQLite development database (auto-created)
├── frontend/
│   ├── index.html            # HTML entry point with Inter font & icons
│   ├── package.json          # Frontend dependencies & Vite scripts
│   ├── vite.config.js        # Vite config with backend API proxy
│   ├── tailwind.config.js    # Tailwind styling with navy blue theme & dark mode
│   ├── postcss.config.js     # PostCSS setup
│   └── src/
│       ├── main.jsx          # React DOM entrypoint
│       ├── App.jsx           # Root application component & routing
│       ├── index.css         # Tailwind base directives & typography
│       ├── components/       # Reusable UI components (Navbar, Sidebar, Modal, Badge)
│       ├── pages/            # View pages (Landing, Login, Inbox, Compose, Keys, Lab)
│       ├── crypto/           # Web Crypto API engine (RSA, AES, Signatures, Fingerprints)
│       ├── services/         # Axios API clients
│       └── context/          # React Auth, Key, and Theme contexts
├── PROJECT_PLAN.md           # 10-Phase implementation roadmap
├── SYSTEM_ARCHITECTURE.md    # In-depth architectural & threat model document
├── DATABASE_SCHEMA.md        # Database tables, relationships, and ER diagram
├── package.json              # Root project convenience scripts
├── requirements.txt          # Root Python dependencies
└── README.md                 # Project documentation & execution guide
```

---

## 🚀 Quickstart & Setup

### Prerequisites
- **Node.js**: `v18.x` or higher (`v24.x` supported)
- **Python**: `3.10+` (`3.13` supported)

---

### 1. Backend Setup

```bash
# From the project root:
# 1. Create a virtual environment (if not already created)
python -m venv venv

# 2. Activate virtual environment
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# Or Command Prompt:
.\venv\Scripts\activate.bat
# Linux / macOS:
source venv/bin/activate

# 3. Install backend dependencies
pip install -r requirements.txt

# 4. Start the Flask backend server
python backend/app.py
```
Backend will start on `http://127.0.0.1:5000` (Health Check: `http://127.0.0.1:5000/api/health`).

---

### 2. Frontend Setup

In a separate terminal window:

```bash
# Navigate to the frontend directory
cd frontend

# Install npm dependencies (if not already done)
npm install

# Start Vite development server
npm run dev
```
Frontend will be available at `http://localhost:5173`.

---

## 🧪 Testing the Health Endpoint

Verify that the backend is running and connected:

```bash
# Test the backend health endpoint
curl http://127.0.0.1:5000/api/health
```

Expected JSON response:
```json
{
  "status": "healthy",
  "service": "SecureMail Cryptographic Backend",
  "version": "1.0.0",
  "database": "connected",
  "cryptography": {
    "asymmetric": "RSA-OAEP-2048/3072 (SHA-256)",
    "symmetric": "AES-256-GCM",
    "signature": "RSA-PSS (SHA-256)",
    "digest": "SHA-256"
  }
}
```

---

## 🔒 Security Design Notice
- **Zero Server-Side Plaintext**: Plaintext email content is never transmitted across the network or stored in the database.
- **Client-Side Key Management**: Users generate RSA key pairs locally; only the public keys and key fingerprints are uploaded.
- **Integrity Guarantee**: Tampered ciphertexts trigger an immediate authentication tag verification error in AES-GCM before any plaintext is rendered.
