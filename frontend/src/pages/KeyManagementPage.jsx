import React, { useState } from 'react';
import { 
  Key, 
  ShieldCheck, 
  Download, 
  Upload, 
  RotateCw, 
  Copy, 
  Check, 
  AlertCircle, 
  CheckCircle, 
  Lock, 
  FileText,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';
import { useKeys } from '../context/KeyContext';

export default function KeyManagementPage() {
  const { 
    hasServerKeys, 
    serverKeyInfo, 
    keysUnlocked, 
    privateKeys, 
    loading, 
    generateAndPublishNewKeys, 
    downloadEncryptedBackup, 
    importBackupFile 
  } = useKeys();

  const [keySize, setKeySize] = useState(2048);
  const [passphrase, setPassphrase] = useState('');
  const [importPassphrase, setImportPassphrase] = useState('');
  const [backupJsonInput, setBackupJsonInput] = useState('');
  const [copiedEnc, setCopiedEnc] = useState(false);
  const [copiedSig, setCopiedSig] = useState(false);
  const [copiedFp, setCopiedFp] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Generate / Rotate keys
  const handleGenerate = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setActionLoading(true);
    try {
      const res = await generateAndPublishNewKeys(keySize);
      setStatusMessage(`Success! Generated RSA-${keySize} key pair (Version ${res.version}). Public keys published to server.`);
    } catch (err) {
      setErrorMessage(err.message || 'Key generation failed.');
    } finally {
      setActionLoading(false);
    }
  };

  // Download encrypted backup
  const handleExportBackup = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!passphrase || passphrase.length < 8) {
      setErrorMessage('Backup passphrase must be at least 8 characters long.');
      return;
    }

    try {
      const backupJson = await downloadEncryptedBackup(passphrase);
      // Trigger file download
      const blob = new Blob([backupJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `securemail-private-keys-${new Date().toISOString().slice(0, 10)}.securekey`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatusMessage('Encrypted key backup downloaded successfully! Store this file safely offline.');
      setPassphrase('');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to export backup.');
    }
  };

  // Import backup file
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setBackupJsonInput(event.target.result);
    };
    reader.readAsText(file);
  };

  const handleImportBackup = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!backupJsonInput.trim() || !importPassphrase) {
      setErrorMessage('Please select a .securekey backup file and enter its passphrase.');
      return;
    }

    try {
      const res = await importBackupFile(backupJsonInput, importPassphrase);
      setStatusMessage(`Success! Private keys decrypted and unlocked in browser memory. Fingerprint: ${res.fingerprint}`);
      setImportPassphrase('');
      setBackupJsonInput('');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to restore backup: incorrect passphrase or corrupted file.');
    }
  };

  const copyToClipboard = (text, setCopied) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-navy-800">
        <h1 className="text-xl font-bold text-navy-900 dark:text-white flex items-center space-x-2">
          <Key className="w-5 h-5 text-blue-600" />
          <span>Cryptographic Key Management</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your RSA-OAEP encryption and RSA-PSS signing keys. Private keys never leave your device.
        </p>
      </div>

      {/* Status Notifications */}
      {statusMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center space-x-2.5">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-300 flex items-center space-x-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Top Banner: Current Key State */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-soft">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Server Public Key Status</span>
          <div className="flex items-center space-x-2 mt-2">
            {hasServerKeys ? (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="font-bold text-sm text-navy-900 dark:text-white">Active (v{serverKeyInfo?.key_version})</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <span className="font-bold text-sm text-amber-600 dark:text-amber-400">Not Published</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Available for recipient public lookups</p>
        </div>

        <div className="p-4 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-soft">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Local Private Key Status</span>
          <div className="flex items-center space-x-2 mt-2">
            {keysUnlocked ? (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">Unlocked in Memory</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-slate-400" />
                <span className="font-bold text-sm text-slate-500">Locked / Not Loaded</span>
              </>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Required to decrypt inbox messages</p>
        </div>

        <div className="p-4 bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-soft">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Cryptographic Standards</span>
          <p className="text-xs font-mono font-semibold text-blue-600 dark:text-blue-400 mt-2">
            RSA-OAEP-2048 (SHA-256)
          </p>
          <p className="text-[11px] text-slate-400 mt-1">RSA-PSS Signatures &bull; AES-256-GCM</p>
        </div>
      </div>

      {/* Section 1: Generate or Rotate Keys */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-navy-800">
          <div>
            <h3 className="font-bold text-sm text-navy-900 dark:text-white flex items-center space-x-2">
              <RotateCw className="w-4 h-4 text-blue-600" />
              <span>{hasServerKeys ? 'Rotate RSA Cryptographic Keys' : 'Generate Initial RSA Key Pairs'}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Generates fresh RSA-OAEP and RSA-PSS key pairs in your browser using the native Web Crypto API.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={keySize}
              onChange={(e) => setKeySize(Number(e.target.value))}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-900 dark:text-white focus:outline-none"
            >
              <option value={2048}>RSA-2048 (Recommended)</option>
              <option value={3072}>RSA-3072 (High Security)</option>
            </select>

            <button
              onClick={handleGenerate}
              disabled={actionLoading || loading}
              className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition disabled:opacity-50"
            >
              {actionLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Computing Primes...</span>
                </>
              ) : (
                <>
                  <Key className="w-3.5 h-3.5" />
                  <span>{hasServerKeys ? 'Rotate Keys' : 'Generate Keys'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Display Public Key and Fingerprint */}
        {(serverKeyInfo || privateKeys) && (
          <div className="space-y-4 pt-2">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <span>Public Key Fingerprint (SHA-256)</span>
                <button
                  onClick={() => copyToClipboard(serverKeyInfo?.fingerprint || privateKeys?.fingerprint, setCopiedFp)}
                  className="inline-flex items-center text-blue-600 hover:text-blue-500 text-[11px]"
                >
                  {copiedFp ? <Check className="w-3 h-3 mr-1 text-emerald-500" /> : <Copy className="w-3 h-3 mr-1" />}
                  {copiedFp ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-navy-700 font-mono text-xs text-navy-900 dark:text-white break-all">
                {serverKeyInfo?.fingerprint || privateKeys?.fingerprint}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <span>RSA-OAEP Public Encryption Key</span>
                  <button
                    onClick={() => copyToClipboard(serverKeyInfo?.public_encryption_key || privateKeys?.pubEncPem, setCopiedEnc)}
                    className="inline-flex items-center text-blue-600 hover:text-blue-500 text-[11px]"
                  >
                    {copiedEnc ? <Check className="w-3 h-3 mr-1 text-emerald-500" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copiedEnc ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={4}
                  value={serverKeyInfo?.public_encryption_key || privateKeys?.pubEncPem || ''}
                  className="w-full p-2.5 font-mono text-[10px] rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <span>RSA-PSS Public Signing Key</span>
                  <button
                    onClick={() => copyToClipboard(serverKeyInfo?.public_signing_key || privateKeys?.pubSigPem, setCopiedSig)}
                    className="inline-flex items-center text-blue-600 hover:text-blue-500 text-[11px]"
                  >
                    {copiedSig ? <Check className="w-3 h-3 mr-1 text-emerald-500" /> : <Copy className="w-3 h-3 mr-1" />}
                    {copiedSig ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={4}
                  value={serverKeyInfo?.public_signing_key || privateKeys?.pubSigPem || ''}
                  className="w-full p-2.5 font-mono text-[10px] rounded-xl bg-slate-50 dark:bg-navy-800/80 border border-slate-200 dark:border-navy-700 text-slate-600 dark:text-slate-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Secure Backup Export & Import */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Export Backup Card */}
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-navy-900 dark:text-white flex items-center space-x-2">
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Export Encrypted Key Backup</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Exports your active private keys into an encrypted `.securekey` file protected by a master passphrase (PBKDF2 100,000 iterations + AES-256-GCM).
            </p>

            <form onSubmit={handleExportBackup} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Backup Passphrase (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  disabled={!keysUnlocked}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter a strong passphrase..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                />
              </div>

              <button
                type="submit"
                disabled={!keysUnlocked || !passphrase}
                className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-500/20 transition disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Encrypted .securekey</span>
              </button>
            </form>
          </div>

          {!keysUnlocked && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-4">
              * Generate keys first or import an existing backup to enable export.
            </p>
          )}
        </div>

        {/* Import Backup Card */}
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft">
          <h3 className="font-bold text-sm text-navy-900 dark:text-white flex items-center space-x-2">
            <Upload className="w-4 h-4 text-indigo-600" />
            <span>Restore / Import Key Backup</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Unlock and restore your private keys on this browser session by uploading your `.securekey` backup.
          </p>

          <form onSubmit={handleImportBackup} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Select .securekey file
              </label>
              <input
                type="file"
                accept=".securekey,.json"
                onChange={handleFileSelect}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-navy-800 dark:file:text-blue-400 hover:file:bg-blue-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Passphrase Used During Backup
              </label>
              <input
                type="password"
                required
                value={importPassphrase}
                onChange={(e) => setImportPassphrase(e.target.value)}
                placeholder="Enter key passphrase..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-800 text-navy-950 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={!backupJsonInput || !importPassphrase}
              className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-500/20 transition disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Unlock & Restore Keys</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
