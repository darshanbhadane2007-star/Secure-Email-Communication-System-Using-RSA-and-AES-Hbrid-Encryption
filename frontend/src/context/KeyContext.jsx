import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { 
  generateRSAOAEPKeyPair, 
  generateRSAPSSKeyPair, 
  exportPublicKeyToPEM, 
  computeKeyFingerprint,
  exportEncryptedPrivateKeyBackup,
  importEncryptedPrivateKeyBackup
} from '../crypto/webCrypto';
import { useAuth } from './AuthContext';

const KeyContext = createContext(null);

export function KeyProvider({ children }) {
  const { token } = useAuth();
  return <SessionKeys key={token || 'guest'}>{children}</SessionKeys>;
}

function SessionKeys({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [hasServerKeys, setHasServerKeys] = useState(false);
  const [serverKeyInfo, setServerKeyInfo] = useState(null);
  const [keysUnlocked, setKeysUnlocked] = useState(false);
  const [privateKeys, setPrivateKeys] = useState(null); // { encKey: CryptoKey, sigKey: CryptoKey }
  const [loading, setLoading] = useState(false);

  // Load server key status when authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      setHasServerKeys(false);
      setServerKeyInfo(null);
      setKeysUnlocked(false);
      setPrivateKeys(null);
      return;
    }

    const checkServerKeys = async () => {
      try {
        const res = await api.get('/keys/my-keys');
        if (res.data.active_key) {
          setHasServerKeys(true);
          setServerKeyInfo(res.data.active_key);
        } else {
          setHasServerKeys(false);
          setServerKeyInfo(null);
        }
      } catch (err) {
        console.error('Failed to load server keys');
      }
    };

    checkServerKeys();
  }, [isAuthenticated]);

  // Generate fresh RSA key pairs in browser and publish public keys to server
  const generateAndPublishNewKeys = async (modulusLength = 2048) => {
    setLoading(true);
    try {
      // 1. Generate RSA-OAEP key pair for encryption
      const rsaOaepPair = await generateRSAOAEPKeyPair(modulusLength);
      // 2. Generate RSA-PSS key pair for signatures
      const rsaPssPair = await generateRSAPSSKeyPair(modulusLength);

      // 3. Export public keys to standard SPKI PEM
      const pubEncPem = await exportPublicKeyToPEM(rsaOaepPair.publicKey);
      const pubSigPem = await exportPublicKeyToPEM(rsaPssPair.publicKey);

      // 4. Compute SHA-256 fingerprint
      const fingerprint = await computeKeyFingerprint(pubEncPem);

      // 5. Publish public keys to Flask backend
      const res = await api.post('/keys/generate', {
        public_encryption_key: pubEncPem,
        public_signing_key: pubSigPem,
        fingerprint: fingerprint
      });

      // 6. Keep private keys safely in browser state
      const privateBundle = {
        encKey: rsaOaepPair.privateKey,
        sigKey: rsaPssPair.privateKey,
        pubEncPem,
        pubSigPem,
        fingerprint
      };

      setPrivateKeys(privateBundle);
      setKeysUnlocked(true);
      setHasServerKeys(true);
      setServerKeyInfo(res.data.key);

      return {
        success: true,
        fingerprint,
        version: res.data.key.key_version
      };
    } catch (err) {
      console.error('Key generation failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Export encrypted backup file (.securekey)
  const downloadEncryptedBackup = async (passphrase) => {
    if (!privateKeys) {
      throw new Error('No private keys currently unlocked in memory to export.');
    }
    // Export raw JWK representations
    const jwkEnc = await window.crypto.subtle.exportKey('jwk', privateKeys.encKey);
    const jwkSig = await window.crypto.subtle.exportKey('jwk', privateKeys.sigKey);

    const keysToBackup = {
      jwkEnc,
      jwkSig,
      pubEncPem: privateKeys.pubEncPem,
      pubSigPem: privateKeys.pubSigPem,
      fingerprint: privateKeys.fingerprint,
      userEmail: user?.email
    };

    return await exportEncryptedPrivateKeyBackup(keysToBackup, passphrase);
  };

  // Import backup and unlock keys
  const importBackupFile = async (jsonString, passphrase) => {
    setLoading(true);
    try {
      const decrypted = await importEncryptedPrivateKeyBackup(jsonString, passphrase);
      
      if (decrypted.userEmail && decrypted.userEmail.toLowerCase() !== user.email.toLowerCase()) {
        throw new Error('That backup belongs to a different account.');
      }

      // Import JWKs back to CryptoKeys
      const encKey = await window.crypto.subtle.importKey(
        'jwk',
        decrypted.jwkEnc,
        { name: 'RSA-OAEP', hash: 'SHA-256' },
        true,
        ['decrypt']
      );

      const sigKey = await window.crypto.subtle.importKey(
        'jwk',
        decrypted.jwkSig,
        { name: 'RSA-PSS', hash: 'SHA-256' },
        true,
        ['sign']
      );

      const privateBundle = {
        encKey,
        sigKey,
        pubEncPem: decrypted.pubEncPem,
        pubSigPem: decrypted.pubSigPem,
        fingerprint: decrypted.fingerprint
      };

      setPrivateKeys(privateBundle);
      setKeysUnlocked(true);
      return { success: true, fingerprint: decrypted.fingerprint };
    } catch (err) {
      console.error('Import failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyContext.Provider value={{
      hasServerKeys,
      serverKeyInfo,
      keysUnlocked,
      privateKeys,
      loading,
      generateAndPublishNewKeys,
      downloadEncryptedBackup,
      importBackupFile
    }}>
      {children}
    </KeyContext.Provider>
  );
}

export const useKeys = () => useContext(KeyContext);

