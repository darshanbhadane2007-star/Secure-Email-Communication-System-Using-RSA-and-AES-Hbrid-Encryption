import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, 
  Lock, 
  Key, 
  Mail, 
  CheckCircle, 
  AlertCircle, 
  ArrowRight, 
  Cpu, 
  Binary, 
  Terminal, 
  RefreshCw,
  Sun,
  Moon,
  ExternalLink,
  Layers,
  FileCheck
} from 'lucide-react';
import { checkHealth } from '../services/api';

export default function LandingPage() {
  const [health, setHealth] = useState(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [healthError, setHealthError] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  const fetchStatus = async () => {
    setLoadingHealth(true);
    setHealthError(null);
    try {
      const data = await checkHealth();
      setHealth(data);
    } catch (err) {
      setHealthError(err.message || 'Could not connect to Flask backend');
    } finally {
      setLoadingHealth(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const cryptoSteps = [
    {
      title: "1. Client AES-256-GCM Encryption",
      desc: "A random 256-bit symmetric session key and fresh 96-bit nonce are generated in the browser. The message body is encrypted into authenticated ciphertext with a 128-bit MAC tag.",
      badge: "Symmetric Encryption",
      icon: Lock,
      color: "text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400"
    },
    {
      title: "2. RSA-OAEP Key Wrapping",
      desc: "The ephemeral 256-bit AES key is encrypted using the recipient's verified RSA-OAEP public key (SHA-256 padding). Only the recipient's private key can unlock it.",
      badge: "Asymmetric Key Encapsulation",
      icon: Key,
      color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-400"
    },
    {
      title: "3. RSA-PSS Digital Signature",
      desc: "The message envelope is digitally signed using the sender's RSA-PSS private key, ensuring non-repudiation and immediate detection of any in-transit tampering.",
      badge: "Digital Signature",
      icon: FileCheck,
      color: "text-teal-600 bg-teal-50 dark:bg-teal-900/30 dark:text-teal-400"
    },
    {
      title: "4. Zero-Knowledge Relay & Decryption",
      desc: "The backend server stores only ciphertext. When fetched, the recipient decrypts the AES key locally, verifies the AEAD tag and signature, and renders the verified plaintext.",
      badge: "Zero-Knowledge Delivery",
      icon: Shield,
      color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400"
    }
  ];

  return (
    <div className={`min-h-screen [overflow-wrap:anywhere] transition-colors duration-200 ${isDarkMode ? 'dark bg-navy-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/80 dark:bg-navy-900/80 border-b border-slate-200/80 dark:border-navy-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center space-x-1 sm:space-x-3">
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-navy-800 to-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-900/20">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-bold text-base sm:text-xl tracking-tight text-navy-900 dark:text-white">Secure<span className="text-blue-600">Mail</span></span>
                <span className="hidden xl:inline ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">RSA + AES Hybrid</span>
              </div>
            </div>

            {/* Nav links */}
            <div className="hidden lg:flex items-center space-x-8 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a href="#how-it-works" className="hover:text-blue-600 dark:hover:text-blue-400 transition">How It Works</a>
              <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition">Security Features</a>
              <a href="#modular-lab" className="hover:text-blue-600 dark:hover:text-blue-400 transition">Modular Lab</a>
              <a href="#api-status" className="hover:text-blue-600 dark:hover:text-blue-400 transition">System Status</a>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-1 sm:space-x-3">
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
                title="Toggle Theme"
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              <Link 
                to="/login"
                className="hidden sm:inline-flex items-center px-2 sm:px-4 py-2 border border-slate-300 dark:border-navy-700 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-200 bg-white dark:bg-navy-800 hover:bg-slate-50 dark:hover:bg-navy-700 transition"
              >
                Sign In
              </Link>
              <Link 
                to="/register"
                className="inline-flex items-center px-2 sm:px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 transition shadow-blue-500/20"
              >
                Get Started
                <ArrowRight className="hidden sm:block ml-2 w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            {/* Live Backend Connection Indicator */}
            <div className="inline-flex flex-wrap items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-medium border mb-8 backdrop-blur-sm bg-white/60 dark:bg-navy-900/60 border-slate-200 dark:border-navy-800 shadow-sm">
              <span className={`w-2 h-2 rounded-full ${loadingHealth ? 'bg-amber-400 animate-ping' : health ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              <span className="text-slate-700 dark:text-slate-300">
                {loadingHealth ? 'Connecting to Backend...' : health ? `Backend: ${health.service} v${health.version}` : 'Backend: Disconnected'}
              </span>
              <button onClick={fetchStatus} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <RefreshCw className={`w-3 h-3 ${loadingHealth ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-navy-950 dark:text-white leading-tight">
              True End-to-End <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Encrypted Email</span> via Hybrid Cryptography
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
              Engineered with <span className="font-semibold text-slate-900 dark:text-white">AES-256-GCM</span> authenticated bulk encryption, <span className="font-semibold text-slate-900 dark:text-white">RSA-OAEP-2048</span> key wrapping, and <span className="font-semibold text-slate-900 dark:text-white">RSA-PSS</span> digital signatures executed exclusively in your browser.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link 
                to="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 border border-transparent text-base font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/25 transition"
              >
                Launch Encrypted Inbox
                <ArrowRight className="ml-2 w-5 h-5" />
              </Link>
              <a
                href="#modular-lab"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 border border-slate-300 dark:border-navy-700 text-base font-semibold rounded-xl text-slate-800 dark:text-slate-200 bg-white dark:bg-navy-900 hover:bg-slate-50 dark:hover:bg-navy-800 transition"
              >
                <Cpu className="mr-2 w-5 h-5 text-blue-600" />
                Explore Modular Arithmetic Lab
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Cryptographic Workflow Interactive Showcase */}
      <section id="how-it-works" className="py-16 bg-white dark:bg-navy-900 border-y border-slate-200 dark:border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-wider font-bold text-blue-600 dark:text-blue-400">Security Architecture</span>
            <h2 className="text-3xl font-bold tracking-tight text-navy-950 dark:text-white mt-2">
              How Hybrid Cryptography Protects Your Email
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 text-sm">
              Neither the server nor the database ever holds your plaintext, session keys, or private keys.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {cryptoSteps.map((step, idx) => {
              const IconComp = step.icon;
              return (
                <div 
                  key={idx}
                  onClick={() => setActiveStep(idx)}
                  className={`cursor-pointer rounded-2xl p-6 border transition-all duration-200 ${
                    activeStep === idx 
                      ? 'border-blue-500 shadow-lg shadow-blue-500/10 bg-slate-50 dark:bg-navy-800' 
                      : 'border-slate-200 dark:border-navy-700/60 bg-white dark:bg-navy-900/50 hover:border-slate-300 dark:hover:border-navy-600'
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${step.color}`}>
                    <IconComp className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-700 text-slate-600 dark:text-slate-300">
                    {step.badge}
                  </span>
                  <h3 className="font-bold text-base text-navy-950 dark:text-white mt-3">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Detailed step preview box */}
          <div className="mt-8 p-6 rounded-2xl bg-slate-900 text-slate-200 font-mono text-xs overflow-x-auto shadow-inner border border-slate-800">
            <div className="flex flex-wrap gap-2 items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex flex-wrap items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-red-500 inline-block"></span>
                <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block"></span>
                <span className="w-3 h-3 rounded-full bg-green-500 inline-block"></span>
                <span className="text-slate-400 ml-2">securemail-crypto-engine // Web Crypto API</span>
              </div>
              <span className="text-blue-400 font-sans font-semibold text-xs">Step {activeStep + 1} of 4</span>
            </div>
            {activeStep === 0 && (
              <div>
                <p className="text-emerald-400">// Client generates ephemeral AES-256 session key and 96-bit IV</p>
                <p>const aesKey = await window.crypto.subtle.generateKey({"{"} name: "AES-GCM", length: 256 {"}"}, true, ["encrypt", "decrypt"]);</p>
                <p>const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit unique nonce</p>
                <p>const ciphertext = await window.crypto.subtle.encrypt({"{"} name: "AES-GCM", iv: iv, tagLength: 128 {"}"}, aesKey, encodedMessage);</p>
              </div>
            )}
            {activeStep === 1 && (
              <div>
                <p className="text-indigo-400">// Client encapsulates AES key with Recipient's RSA-OAEP Public Key</p>
                <p>const rawAesKey = await window.crypto.subtle.exportKey("raw", aesKey);</p>
                <p>const encryptedAesKey = await window.crypto.subtle.encrypt({"{"} name: "RSA-OAEP" {"}"}, recipientRsaPublicKey, rawAesKey);</p>
                <p className="text-slate-400">// Resulting encrypted AES key is safe to transmit across untrusted networks</p>
              </div>
            )}
            {activeStep === 2 && (
              <div>
                <p className="text-teal-400">// Client digitally signs the message digest using RSA-PSS</p>
                <p>const digest = await window.crypto.subtle.digest("SHA-256", payloadBuffer);</p>
                <p>const signature = await window.crypto.subtle.sign({"{"} name: "RSA-PSS", saltLength: 32 {"}"}, senderSigningKey, digest);</p>
                <p className="text-slate-400">// Recipient validates signature against sender's published RSA-PSS public key</p>
              </div>
            )}
            {activeStep === 3 && (
              <div>
                <p className="text-emerald-400">// Zero-Knowledge Receipt & Decryption</p>
                <p>const recoveredAesKey = await window.crypto.subtle.decrypt({"{"} name: "RSA-OAEP" {"}"}, recipientPrivateKey, encryptedAesKey);</p>
                <p>const decryptedBuffer = await window.crypto.subtle.decrypt({"{"} name: "AES-GCM", iv: iv, tagLength: 128 {"}"}, recoveredKey, ciphertext);</p>
                <p className="text-slate-400">// Integrity is mathematically verified: Any tampered bit throws an OperationError</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Modular Arithmetic Educational Engine Section */}
      <section id="modular-lab" className="py-16 bg-slate-50 dark:bg-navy-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex flex-wrap items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300 mb-4">
                <Binary className="w-3.5 h-3.5" />
                <span>Discrete Mathematics & Cryptography</span>
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-navy-950 dark:text-white">
                Interactive Modular Arithmetic Laboratory
              </h2>
              <p className="mt-4 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                Understand the mathematical elegance powering RSA. SecureMail includes a specialized educational sandbox where students and security engineers can experiment with prime numbers, Euler's totient function, coprime public exponents, and modular inverses step by step.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-navy-900 dark:text-white">Prime Selection & Modulus</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Generate or choose distinct primes p and q to calculate composite modulus n = p * q.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-navy-900 dark:text-white">Euler's Totient & Coprime Exponent</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Compute φ(n) = (p - 1)(q - 1) and test coprimality gcd(e, φ(n)) = 1.</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-navy-900 dark:text-white">Extended Euclidean Inverse Calculation</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Solve d * e ≡ 1 (mod φ(n)) and simulate c = m^e mod n encryption and m = c^d mod n decryption.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Math Card Preview */}
            <div className="rounded-2xl p-6 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 shadow-card">
              <div className="flex flex-wrap gap-2 items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-800">
                <div className="flex flex-wrap items-center space-x-2">
                  <Cpu className="w-5 h-5 text-blue-600" />
                  <span className="font-bold text-sm text-navy-900 dark:text-white">Modular RSA Equation Preview</span>
                </div>
                <span className="text-xs font-mono text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400 px-2 py-0.5 rounded">
                  SymPy Ready
                </span>
              </div>

              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/60 dark:border-navy-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Prime p</span>
                    <p className="font-mono text-base font-bold text-navy-900 dark:text-white mt-1">61</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/60 dark:border-navy-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Prime q</span>
                    <p className="font-mono text-base font-bold text-navy-900 dark:text-white mt-1">53</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/60 dark:border-navy-700">
                  <div className="flex flex-wrap gap-2 justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Modulus n = p × q</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">61 × 53</span>
                  </div>
                  <p className="font-mono text-lg font-bold text-navy-900 dark:text-white mt-1">3233</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/60 dark:border-navy-700">
                  <div className="flex flex-wrap gap-2 justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Euler's Totient φ(n)</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">(61 - 1) × (53 - 1)</span>
                  </div>
                  <p className="font-mono text-lg font-bold text-navy-900 dark:text-white mt-1">3120</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/60 dark:border-navy-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Public Exponent (e)</span>
                    <p className="font-mono text-base font-bold text-navy-900 dark:text-white mt-1">17</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/60 dark:border-navy-700">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Private Exponent (d)</span>
                    <p className="font-mono text-base font-bold text-navy-900 dark:text-white mt-1">2753</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Backend Health Check & API Status Card */}
      <section id="api-status" className="py-16 bg-white dark:bg-navy-900 border-t border-slate-200 dark:border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl p-6 sm:p-8 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 shadow-soft">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200 dark:border-navy-800 gap-4">
              <div>
                <div className="flex flex-wrap items-center space-x-2">
                  <Terminal className="w-5 h-5 text-blue-600" />
                  <h3 className="text-xl font-bold text-navy-900 dark:text-white">System Diagnostics & Backend API Health</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Active verification between React Frontend (Vite) and Python Flask API
                </p>
              </div>

              <button
                onClick={fetchStatus}
                disabled={loadingHealth}
                className="inline-flex items-center px-4 py-2 text-xs font-semibold rounded-lg bg-white dark:bg-navy-800 border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-700 text-slate-700 dark:text-slate-200 shadow-sm transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-2 ${loadingHealth ? 'animate-spin' : ''}`} />
                Re-check API
              </button>
            </div>

            {loadingHealth && (
              <div className="py-12 text-center">
                <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Checking the mail service…</p>
              </div>
            )}

            {!loadingHealth && health && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Service Name & Status</span>
                  <div className="flex flex-wrap items-center space-x-2 mt-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span className="font-semibold text-sm text-navy-900 dark:text-white">{health.service}</span>
                  </div>
                  <span className="text-xs text-slate-400 mt-1 block">API Version: {health.version}</span>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Database Connection</span>
                  <div className="flex flex-wrap items-center space-x-2 mt-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    <span className="font-semibold text-sm text-navy-900 dark:text-white capitalize">{health.database}</span>
                  </div>
                  <span className="text-xs text-slate-400 mt-1 block">SQLite ORM Initialized</span>
                </div>

                <div className="p-4 rounded-xl bg-white dark:bg-navy-900 border border-slate-200/80 dark:border-navy-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Cryptographic Engine Suite</span>
                  <p className="font-mono text-xs text-blue-600 dark:text-blue-400 mt-2 font-semibold">
                    {health.cryptography?.asymmetric}
                  </p>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {health.cryptography?.symmetric} &bull; {health.cryptography?.signature}
                  </p>
                </div>
              </div>
            )}

            {!loadingHealth && healthError && (
              <div className="mt-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-200">Backend Connection Notice</h4>
                  <p className="text-xs text-rose-700 dark:text-rose-400 mt-1">{healthError}</p>
                  <p className="text-xs text-slate-500 mt-2">Make sure `python backend/app.py` is running on port 5000.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 bg-white dark:bg-navy-950 border-t border-slate-200 dark:border-navy-900 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex flex-wrap items-center space-x-2">
            <Shield className="w-4 h-4 text-blue-600" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">SecureMail</span>
            <span>&bull; Hybrid Cryptography & Modular Arithmetic System</span>
          </div>
          <div>
            Built with React, Vite, Tailwind CSS, Flask, Web Crypto API & PyCryptodome.
          </div>
        </div>
      </footer>
    </div>
  );
}

