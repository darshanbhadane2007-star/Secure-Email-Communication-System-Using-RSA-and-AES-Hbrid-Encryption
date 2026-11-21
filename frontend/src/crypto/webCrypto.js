/**
 * SecureMail Web Crypto API Cryptographic Engine
 * Hybrid Encryption: RSA-OAEP-2048/3072 + AES-256-GCM + RSA-PSS Signatures
 * Zero-Knowledge guarantee: All encryption and decryption occurs purely in the browser.
 */

// Helper: Uint8Array <-> Base64
export function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export function base64ToArrayBuffer(base64) {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Convert CryptoKey to SPKI PEM string
export async function exportPublicKeyToPEM(publicKey) {
  const exported = await window.crypto.subtle.exportKey('spki', publicKey);
  const base64 = arrayBufferToBase64(exported);
  const pem = `-----BEGIN PUBLIC KEY-----\n${base64.match(/.{1,64}/g).join('\n')}\n-----END PUBLIC KEY-----`;
  return pem;
}

// Convert SPKI PEM string to CryptoKey
export async function importPublicKeyFromPEM(pem, algorithmType = 'RSA-OAEP') {
  const cleanPem = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s+/g, '');
  const binaryDer = base64ToArrayBuffer(cleanPem);

  const algorithm = algorithmType === 'RSA-PSS' 
    ? { name: 'RSA-PSS', hash: 'SHA-256' }
    : { name: 'RSA-OAEP', hash: 'SHA-256' };

  const usages = algorithmType === 'RSA-PSS' ? ['verify'] : ['encrypt'];

  return await window.crypto.subtle.importKey(
    'spki',
    binaryDer,
    algorithm,
    true,
    usages
  );
}

// Compute SHA-256 fingerprint in colon-separated HEX (e.g. 3F:A2:4B:...)
export async function computeKeyFingerprint(publicKeyOrPem) {
  let derBuffer;
  if (typeof publicKeyOrPem === 'string') {
    const cleanPem = publicKeyOrPem
      .replace(/-----BEGIN PUBLIC KEY-----/g, '')
      .replace(/-----END PUBLIC KEY-----/g, '')
      .replace(/\s+/g, '');
    derBuffer = base64ToArrayBuffer(cleanPem);
  } else {
    derBuffer = await window.crypto.subtle.exportKey('spki', publicKeyOrPem);
  }

  const hashBuffer = await window.crypto.subtle.digest('SHA-256', derBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hexFingerprint = hashArray
    .map(b => b.toString(16).padStart(2, '0').toUpperCase())
    .join(':');
  return hexFingerprint;
}

// 1. Generate RSA-OAEP Key Pair (for message session key encryption)
export async function generateRSAOAEPKeyPair(modulusLength = 2048) {
  return await window.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]), // 65537
      hash: 'SHA-256'
    },
    true,
    ['encrypt', 'decrypt']
  );
}

// 2. Generate RSA-PSS Key Pair (for digital signatures and authenticity)
export async function generateRSAPSSKeyPair(modulusLength = 2048) {
  return await window.crypto.subtle.generateKey(
    {
      name: 'RSA-PSS',
      modulusLength: modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]), // 65537
      hash: 'SHA-256'
    },
    true,
    ['sign', 'verify']
  );
}

// 3. Generate Ephemeral AES-256 Key
export async function generateAESKey() {
  return await window.crypto.subtle.generateKey(
    {
      name: 'AES-GCM',
      length: 256
    },
    true,
    ['encrypt', 'decrypt']
  );
}

// 4. Encrypt plaintext with AES-256-GCM using fresh 96-bit nonce
export async function encryptAESGCM(plaintext, aesKey) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  
  // 96-bit (12-byte) initialization vector
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  // In Web Crypto API AES-GCM, the 16-byte auth tag is appended to the ciphertext
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
      tagLength: 128
    },
    aesKey,
    data
  );

  const totalLength = encryptedBuffer.byteLength;
  const tagLength = 16;
  const ciphertextLength = totalLength - tagLength;

  const ciphertextPart = new Uint8Array(encryptedBuffer, 0, ciphertextLength);
  const tagPart = new Uint8Array(encryptedBuffer, ciphertextLength, tagLength);

  return {
    ciphertext: arrayBufferToBase64(ciphertextPart),
    nonce: arrayBufferToBase64(iv),
    authTag: arrayBufferToBase64(tagPart)
  };
}

// 5. Decrypt AES-256-GCM and verify authentication tag
export async function decryptAESGCM(ciphertextBase64, nonceBase64, authTagBase64, aesKey) {
  const ciphertextBytes = new Uint8Array(base64ToArrayBuffer(ciphertextBase64));
  const tagBytes = new Uint8Array(base64ToArrayBuffer(authTagBase64));
  const iv = new Uint8Array(base64ToArrayBuffer(nonceBase64));

  // Combine ciphertext + auth tag into single buffer expected by Web Crypto
  const combined = new Uint8Array(ciphertextBytes.length + tagBytes.length);
  combined.set(ciphertextBytes, 0);
  combined.set(tagBytes, ciphertextBytes.length);

  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128
      },
      aesKey,
      combined
    );
    const decoder = new TextDecoder();
    return decoder.decode(decryptedBuffer);
  } catch (err) {
    throw new Error('Integrity Check Failed: Message ciphertext or authentication tag was corrupted or tampered with!');
  }
}

// 6. Encrypt AES Key with Recipient's RSA-OAEP Public Key
export async function encryptAESKeyWithRSA(aesKey, recipientPublicKey) {
  const rawAesKey = await window.crypto.subtle.exportKey('raw', aesKey);
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    recipientPublicKey,
    rawAesKey
  );
  return arrayBufferToBase64(encryptedBuffer);
}

// 7. Decrypt AES Key using Local RSA-OAEP Private Key
export async function decryptAESKeyWithRSA(encryptedAesKeyBase64, privateKey) {
  const encryptedBuffer = base64ToArrayBuffer(encryptedAesKeyBase64);
  const rawAesKey = await window.crypto.subtle.decrypt(
    { name: 'RSA-OAEP' },
    privateKey,
    encryptedBuffer
  );

  return await window.crypto.subtle.importKey(
    'raw',
    rawAesKey,
    { name: 'AES-GCM' },
    true,
    ['encrypt', 'decrypt']
  );
}

// 8. Sign Envelope with Sender's RSA-PSS Private Key
export async function signMessageRSAPSS(payloadString, privateSigningKey) {
  const encoder = new TextEncoder();
  const data = encoder.encode(payloadString);
  const signatureBuffer = await window.crypto.subtle.sign(
    {
      name: 'RSA-PSS',
      saltLength: 32
    },
    privateSigningKey,
    data
  );
  return arrayBufferToBase64(signatureBuffer);
}

// 9. Verify Envelope Signature with Sender's RSA-PSS Public Key
export async function verifySignatureRSAPSS(payloadString, signatureBase64, publicSigningKey) {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(payloadString);
    const signatureBuffer = base64ToArrayBuffer(signatureBase64);

    return await window.crypto.subtle.verify(
      {
        name: 'RSA-PSS',
        saltLength: 32
      },
      publicSigningKey,
      signatureBuffer,
      data
    );
  } catch (err) {
    return false;
  }
}

// 10. Passphrase-Protected Export/Backup of Private Keys using PBKDF2 + AES-GCM
export async function exportEncryptedPrivateKeyBackup(keysObject, passphrase) {
  const encoder = new TextEncoder();
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  // Derive key from passphrase
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const derivationKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const plainJson = JSON.stringify(keysObject);
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv, tagLength: 128 },
    derivationKey,
    encoder.encode(plainJson)
  );

  const backupPackage = {
    version: 1,
    salt: arrayBufferToBase64(salt),
    iv: arrayBufferToBase64(iv),
    encryptedData: arrayBufferToBase64(encryptedBuffer),
    timestamp: new Date().toISOString()
  };

  return JSON.stringify(backupPackage, null, 2);
}

// 11. Decrypt Private Key Backup
export async function importEncryptedPrivateKeyBackup(backupJsonString, passphrase) {
  const backup = JSON.parse(backupJsonString);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const salt = base64ToArrayBuffer(backup.salt);
  const iv = base64ToArrayBuffer(backup.iv);
  const encryptedData = base64ToArrayBuffer(backup.encryptedData);

  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const derivationKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv, tagLength: 128 },
      derivationKey,
      encryptedData
    );
    return JSON.parse(decoder.decode(decryptedBuffer));
  } catch (err) {
    throw new Error('Incorrect passphrase or corrupted keyfile!');
  }
}
