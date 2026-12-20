import React, { useState } from 'react';
import { 
  X, 
  Send, 
  Lock, 
  ShieldCheck, 
  Key, 
  AlertCircle, 
  CheckCircle, 
  RefreshCw,
  FileCheck
} from 'lucide-react';
import api from '../services/api';
import { 
  generateAESKey, 
  encryptAESGCM, 
  encryptAESKeyWithRSA, 
  importPublicKeyFromPEM, 
  signMessageRSAPSS 
} from '../crypto/webCrypto';
import { useKeys } from '../context/KeyContext';

export default function ComposeModal({ onClose, onSuccess }) {
  const { privateKeys, hasServerKeys } = useKeys();
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const [encrypting, setEncrypting] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    setError(null);

    if (!recipient.trim() || !subject.trim() || !body.trim()) {
      setError('Please fill in recipient, subject, and message body.');
      return;
    }

    if (!privateKeys || !privateKeys.sigKey) {
      setError('You need your active signing key in browser memory to sign messages. Please visit Key Management to generate or unlock your keys.');
      return;
    }

    setEncrypting(true);

    try {
      // Step 1: Lookup Recipient Public Key
      setCurrentStep('Querying recipient public keys from directory...');
      let recipientKeyRes;
      try {
        recipientKeyRes = await api.get(`/keys/public/${encodeURIComponent(recipient.trim().toLowerCase())}`);
      } catch (err) {
        throw new Error(err.response?.data?.error || `Could not find public key for ${recipient}`);
      }

      const recipientPubKeyPem = recipientKeyRes.data.public_encryption_key;
      const recipientRsaKey = await importPublicKeyFromPEM(recipientPubKeyPem, 'RSA-OAEP');

      // Step 2: Generate random 256-bit AES Session Key
      setCurrentStep('Generating 256-bit AES session key & 96-bit nonce...');
      const aesKey = await generateAESKey();

      // Step 3: Encrypt Subject & Body with AES-256-GCM
      setCurrentStep('Encrypting email content with AES-256-GCM...');
      // We combine subject and body into a single structured payload or encrypt both
      const payloadString = JSON.stringify({ subject: subject.trim(), body: body.trim() });
      const { ciphertext, nonce, authTag } = await encryptAESGCM(payloadString, aesKey);

      // Step 4: Encapsulate AES key with Recipient's RSA-OAEP public key
      setCurrentStep("Wrapping AES session key with recipient's RSA-OAEP-2048 key...");
      const encryptedAesKey = await encryptAESKeyWithRSA(aesKey, recipientRsaKey);

      // Step 5: Digitally sign envelope with Sender's RSA-PSS private signing key
      setCurrentStep('Signing envelope with RSA-PSS private key...');
      const envelopeToSign = `${ciphertext}.${nonce}.${authTag}.${encodeURIComponent(recipient.trim().toLowerCase())}`;
      const signature = await signMessageRSAPSS(envelopeToSign, privateKeys.sigKey);

      // Step 6: Dispatch encrypted package to Flask backend
      setCurrentStep('Transmitting zero-knowledge encrypted package to server...');
      await api.post('/messages/send', {
        receiver_email: recipient.trim().toLowerCase(),
        encrypted_subject: ciphertext.substring(0, 32) + '... (Encrypted)', // public label
        encrypted_body: ciphertext,
        encrypted_aes_key: encryptedAesKey,
        nonce: nonce,
        auth_tag: authTag,
        signature: signature,
        sender_fingerprint: privateKeys.fingerprint,
        key_version: recipientKeyRes.data.key_version
      });

      setSuccess(true);
      setCurrentStep('Message dispatched with end-to-end cryptographic confidentiality!');
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 1500);

    } catch (err) {
      console.error('Encryption/send error');
      setError(err.message || 'Failed to encrypt and send message.');
    } finally {
      setEncrypting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl w-full max-w-2xl shadow-elevated overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-navy-800/80 border-b border-slate-200 dark:border-navy-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-navy-900 dark:text-white text-base">Compose Encrypted Email</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Secured with AES-256-GCM & RSA-OAEP</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-navy-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSend} className="p-6 space-y-4 flex-1 overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 flex items-center space-x-2.5">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{currentStep}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Recipient Email (must be registered on SecureMail)
            </label>
            <input
              type="email"
              required
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="e.g. bob@securemail.local"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Subject (will be encrypted with AES-256-GCM)
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Confidential Subject"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Message Body (Zero-Knowledge: Encrypted client-side)
            </label>
            <textarea
              required
              rows={8}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Type your secure message here..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Real-time Crypto Flow Feedback */}
          {encrypting && (
            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-700 dark:text-blue-300 flex items-center space-x-3">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
              <span>{currentStep}</span>
            </div>
          )}

          {/* Footer Controls */}
          <div className="pt-4 border-t border-slate-100 dark:border-navy-800 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Authenticated Encryption Active</span>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={encrypting || success}
                className="inline-flex items-center space-x-2 px-5 py-2.5 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 shadow-md shadow-blue-500/20 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{encrypting ? 'Encrypting...' : 'Encrypt & Send'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

