import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Lock, 
  Unlock, 
  ShieldCheck, 
  AlertTriangle, 
  Trash2, 
  Key, 
  CheckCircle, 
  FileCode, 
  RefreshCw,
  Clock,
  User
} from 'lucide-react';
import api from '../services/api';
import { 
  decryptAESKeyWithRSA, 
  decryptAESGCM, 
  importPublicKeyFromPEM, 
  verifySignatureRSAPSS 
} from '../crypto/webCrypto';
import { useAuth } from '../context/AuthContext';
import { useKeys } from '../context/KeyContext';

export default function EmailDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { privateKeys, keysUnlocked } = useKeys();

  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Decryption state
  const [decryptedData, setDecryptedData] = useState(null);
  const [decrypting, setDecrypting] = useState(false);
  const [decryptionError, setDecryptionError] = useState(null);
  const [signatureStatus, setSignatureStatus] = useState(null); // 'VALID', 'INVALID', 'UNVERIFIED'
  const [showRawEnvelope, setShowRawEnvelope] = useState(false);

  const fetchMessage = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/messages/${id}`);
      setMessage(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch message');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessage();
  }, [id]);

  const handleDecrypt = async () => {
    if (!message) return;
    setDecryptionError(null);
    setDecrypting(true);

    try {
      if (!privateKeys || !privateKeys.encKey) {
        throw new Error('Your private encryption key is not unlocked in browser memory. Please go to Key Management to generate or unlock your private key.');
      }

      // Step 1: Recover 256-bit AES session key using local RSA-OAEP private key
      const recoveredAesKey = await decryptAESKeyWithRSA(message.encrypted_aes_key, privateKeys.encKey);

      // Step 2: Decrypt email payload with AES-256-GCM and verify authentication tag
      const decryptedJsonString = await decryptAESGCM(
        message.encrypted_body,
        message.nonce,
        message.auth_tag,
        recoveredAesKey
      );

      let parsedPayload;
      try {
        parsedPayload = JSON.parse(decryptedJsonString);
      } catch (e) {
        parsedPayload = { subject: message.encrypted_subject, body: decryptedJsonString };
      }

      setDecryptedData(parsedPayload);

      // Step 3: Verify RSA-PSS digital signature using sender's published public signing key
      if (message.sender_signing_key && message.signature) {
        try {
          const senderSigKey = await importPublicKeyFromPEM(message.sender_signing_key, 'RSA-PSS');
          const envelopeToVerify = `${message.encrypted_body}.${message.nonce}.${message.auth_tag}.${message.receiver_email}`;
          const isValid = await verifySignatureRSAPSS(envelopeToVerify, message.signature, senderSigKey);
          setSignatureStatus(isValid ? 'VALID' : 'INVALID');
        } catch (sigErr) {
          console.error('Signature verification error', sigErr);
          setSignatureStatus('INVALID');
        }
      } else {
        setSignatureStatus('UNVERIFIED');
      }

    } catch (err) {
      console.error('Decryption failed', err);
      setDecryptionError(err.message || 'Decryption failed: could not unlock with active private key.');
    } finally {
      setDecrypting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this encrypted email envelope?')) return;
    try {
      await api.delete(`/messages/${id}`);
      navigate('/inbox');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete message');
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-xs text-slate-400">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-600 mb-3" />
        <span>Loading encrypted envelope from server...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-white dark:bg-navy-900 rounded-2xl border border-rose-200 dark:border-rose-900 text-center max-w-lg mx-auto space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h3 className="font-bold text-base text-navy-900 dark:text-white">Access Denied</h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">{error}</p>
        <button 
          onClick={() => navigate('/inbox')}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-700 text-navy-900 dark:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Inbox
        </button>
      </div>
    );
  }

  const isRecipient = user?.id === message.receiver_id;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Navigation */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-navy-800">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-navy-900 dark:hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Messages
        </button>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowRawEnvelope(!showRawEnvelope)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition flex items-center space-x-1.5"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{showRawEnvelope ? 'Hide Ciphertext' : 'Inspect Envelope'}</span>
          </button>

          <button
            onClick={handleDelete}
            className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
            title="Delete Message"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Message Envelope Card */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-soft overflow-hidden">
        {/* Header Metadata */}
        <div className="p-6 border-b border-slate-100 dark:border-navy-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-navy-900 dark:text-white">
              {decryptedData ? decryptedData.subject : message.encrypted_subject}
            </h1>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                <Lock className="w-3 h-3 mr-1" />
                AES-256-GCM + RSA-OAEP
              </span>
              {signatureStatus === 'VALID' && (
                <span className="inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Signature Verified
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-400">
            <div>
              <span className="font-semibold text-navy-900 dark:text-white">From: </span>
              <span>{message.sender_name || 'User'} &lt;{message.sender_email}&gt;</span>
            </div>
            <div>
              <span className="font-semibold text-navy-900 dark:text-white">To: </span>
              <span>{message.receiver_name || 'User'} &lt;{message.receiver_email}&gt;</span>
            </div>
            <div className="flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>{new Date(message.sent_at).toLocaleString()}</span>
            </div>
            {message.sender_key_fingerprint && (
              <div className="truncate font-mono text-[11px]">
                <span className="font-sans font-semibold text-navy-900 dark:text-white">Sender Key FP: </span>
                <span className="text-blue-600 dark:text-blue-400">{message.sender_key_fingerprint}</span>
              </div>
            )}
          </div>
        </div>

        {/* Decryption Control Banner if not decrypted yet */}
        {!decryptedData && (
          <div className="p-6 bg-slate-50 dark:bg-navy-800/60 border-b border-slate-200 dark:border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-navy-900 dark:text-white">
                  Ciphertext Envelope Locked
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isRecipient 
                    ? 'Decrypt the AES session key locally using your private RSA key.' 
                    : 'You sent this message. You can decrypt if your encryption private key is unlocked in memory.'}
                </p>
              </div>
            </div>

            <button
              onClick={handleDecrypt}
              disabled={decrypting}
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition disabled:opacity-50"
            >
              {decrypting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                  <span>Decrypting via Web Crypto...</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 mr-1.5" />
                  <span>Decrypt Message</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Decryption Errors */}
        {decryptionError && (
          <div className="p-4 mx-6 mt-6 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start space-x-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <p className="font-semibold">Decryption Failed</p>
              <p className="mt-0.5">{decryptionError}</p>
              {!keysUnlocked && (
                <Link to="/keys" className="mt-2 inline-block font-bold text-blue-600 underline">
                  Go to Key Management to generate or unlock private keys &rarr;
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Decrypted Plaintext Content */}
        {decryptedData && (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">AEAD Integrity Tag Verified &bull; Confidentiality Guaranteed</span>
              </div>
              <span className="font-mono text-[11px]">AES-256-GCM + RSA-PSS</span>
            </div>

            <div className="prose dark:prose-invert max-w-none text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed p-4 bg-slate-50/50 dark:bg-navy-950/50 rounded-xl border border-slate-100 dark:border-navy-800">
              {decryptedData.body}
            </div>
          </div>
        )}

        {/* Raw Encrypted Envelope Inspector */}
        {showRawEnvelope && (
          <div className="p-6 border-t border-slate-200 dark:border-navy-800 bg-slate-900 text-slate-300 font-mono text-[11px] space-y-3">
            <div className="flex items-center justify-between text-slate-400 font-sans font-bold text-xs pb-2 border-b border-slate-800">
              <span>Zero-Knowledge Envelope Stored on Server</span>
              <span className="text-emerald-400">Cryptographically Encapsulated</span>
            </div>

            <div>
              <span className="text-blue-400">// Encrypted Body (AES-256-GCM Ciphertext Base64):</span>
              <p className="text-slate-400 break-all bg-black/40 p-2 rounded mt-1">{message.encrypted_body}</p>
            </div>

            <div>
              <span className="text-indigo-400">// Wrapped AES Key (RSA-OAEP-2048 Ciphertext Base64):</span>
              <p className="text-slate-400 break-all bg-black/40 p-2 rounded mt-1">{message.encrypted_aes_key}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-amber-400">// 96-bit AES-GCM Nonce:</span>
                <p className="text-slate-400 break-all bg-black/40 p-2 rounded mt-1">{message.nonce}</p>
              </div>
              <div>
                <span className="text-emerald-400">// 128-bit Authentication Tag:</span>
                <p className="text-slate-400 break-all bg-black/40 p-2 rounded mt-1">{message.auth_tag}</p>
              </div>
            </div>

            <div>
              <span className="text-teal-400">// RSA-PSS Digital Signature Base64:</span>
              <p className="text-slate-400 break-all bg-black/40 p-2 rounded mt-1">{message.signature}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
