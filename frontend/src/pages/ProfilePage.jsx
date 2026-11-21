import React from 'react';
import { User, Mail, Shield, Key, Sun, Moon, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKeys } from '../context/KeyContext';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { hasServerKeys, serverKeyInfo, keysUnlocked } = useKeys();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-navy-800">
        <h1 className="text-xl font-bold text-navy-900 dark:text-white flex items-center space-x-2">
          <User className="w-5 h-5 text-blue-600" />
          <span>Profile & Account Settings</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          View your registered cryptographic identity, public key status, and system preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Avatar & User Summary */}
        <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-navy-800 to-blue-600 text-white text-2xl font-bold flex items-center justify-center uppercase shadow-md shadow-blue-500/20">
            {user?.name ? user.name[0] : 'U'}
          </div>
          <h2 className="mt-4 font-bold text-base text-navy-900 dark:text-white">{user?.name}</h2>
          <p className="text-xs text-slate-400">{user?.email}</p>
          <span className="mt-3 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
            SecureMail Verified User
          </span>

          <div className="w-full mt-6 pt-6 border-t border-slate-100 dark:border-navy-800">
            <button
              onClick={logout}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 transition flex items-center justify-center space-x-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out of Account</span>
            </button>
          </div>
        </div>

        {/* Right Column: Key Details & Cryptographic Specs */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-4">
            <h3 className="font-bold text-sm text-navy-900 dark:text-white flex items-center space-x-2">
              <Key className="w-4 h-4 text-blue-600" />
              <span>Active Cryptographic Identity</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
                <span className="text-slate-500 dark:text-slate-400">RSA-OAEP Key Status</span>
                <span className={`font-semibold ${hasServerKeys ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                  {hasServerKeys ? `Published (Version ${serverKeyInfo?.key_version})` : 'Not Generated'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
                <span className="text-slate-500 dark:text-slate-400">Memory Unlocked State</span>
                <span className={`font-semibold ${keysUnlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {keysUnlocked ? 'Private Key Loaded' : 'Locked'}
                </span>
              </div>

              {serverKeyInfo && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700 space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Public Key Fingerprint (SHA-256)</span>
                  <p className="font-mono text-xs text-blue-600 dark:text-blue-400 break-all">
                    {serverKeyInfo.fingerprint}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-800 shadow-soft space-y-3">
            <h3 className="font-bold text-sm text-navy-900 dark:text-white flex items-center space-x-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Security Protocols & Safeguards</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
                <p className="text-slate-500 dark:text-slate-400">Bulk Encryption</p>
                <p className="font-bold text-navy-900 dark:text-white mt-1">AES-256-GCM</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
                <p className="text-slate-500 dark:text-slate-400">Key Encapsulation</p>
                <p className="font-bold text-navy-900 dark:text-white mt-1">RSA-OAEP (SHA-256)</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
                <p className="text-slate-500 dark:text-slate-400">Digital Signatures</p>
                <p className="font-bold text-navy-900 dark:text-white mt-1">RSA-PSS (Salt 32)</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700">
                <p className="text-slate-500 dark:text-slate-400">Key Derivation</p>
                <p className="font-bold text-navy-900 dark:text-white mt-1">PBKDF2 (100k iter)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
