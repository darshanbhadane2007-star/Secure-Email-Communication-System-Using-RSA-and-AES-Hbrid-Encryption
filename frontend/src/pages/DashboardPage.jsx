import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Inbox, 
  Send, 
  Mail, 
  ShieldCheck, 
  Key, 
  Binary, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  ArrowUpRight,
  RefreshCw,
  Plus
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useKeys } from '../context/KeyContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const { hasServerKeys, keysUnlocked, serverKeyInfo } = useKeys();
  const [stats, setStats] = useState({
    total_received: 0,
    total_sent: 0,
    unread_messages: 0,
    encrypted_messages: 0,
    recent_activities: []
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/messages/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Failed to fetch dashboard stats', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    { title: 'Received Emails', value: stats.total_received, icon: Inbox, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-900/30' },
    { title: 'Sent Emails', value: stats.total_sent, icon: Send, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-900/30' },
    { title: 'Unread Messages', value: stats.unread_messages, icon: Mail, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/30' },
    { title: 'Encrypted Envelopes', value: stats.encrypted_messages, icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/30' },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner */}
      <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-r from-navy-900 via-navy-800 to-blue-900 text-white shadow-elevated relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/20 mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero-Knowledge Encryption Vault</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.name || 'User'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
            All messages in your inbox are secured with client-side AES-256-GCM and RSA-OAEP hybrid encryption. Private keys remain strictly under your control.
          </p>

          {!hasServerKeys && (
            <div className="mt-4 p-3 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-between text-xs text-amber-200">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                <span>You have not published your RSA public keys yet. Generate keys to receive messages!</span>
              </div>
              <Link 
                to="/keys"
                className="px-3 py-1 rounded-lg bg-amber-400 text-navy-950 font-bold hover:bg-amber-300 shrink-0 transition"
              >
                Generate Now
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div 
              key={idx}
              className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.title}</span>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.bg} ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-navy-900 dark:text-white">
                  {loading ? '...' : card.value}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Cryptographic Status & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Key Health & Quick Actions */}
        <div className="lg:col-span-1 space-y-6">
          {/* Key Status Card */}
          <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-soft">
            <h3 className="font-bold text-sm text-navy-900 dark:text-white flex items-center space-x-2">
              <Key className="w-4 h-4 text-blue-600" />
              <span>Identity Key Health</span>
            </h3>

            <div className="mt-4 space-y-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700/80">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 dark:text-slate-400">RSA-OAEP Status</span>
                  {hasServerKeys ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center">
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Published
                    </span>
                  ) : (
                    <span className="text-amber-500 font-semibold">Not Published</span>
                  )}
                </div>
                {serverKeyInfo && (
                  <p className="mt-2 font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                    FP: {serverKeyInfo.fingerprint}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-800 border border-slate-200/80 dark:border-navy-700/80">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Local Private Key</span>
                  {keysUnlocked ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center">
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Unlocked in RAM
                    </span>
                  ) : (
                    <span className="text-slate-400">Locked / Not Loaded</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <Link 
                to="/keys" 
                className="w-full flex items-center justify-center space-x-2 py-2 px-3 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 dark:hover:bg-navy-700 text-navy-900 dark:text-white transition"
              >
                <span>Manage Keys & Backup</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Launch Card */}
          <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-soft">
            <h3 className="font-bold text-sm text-navy-900 dark:text-white mb-3">
              Quick Shortcuts
            </h3>
            <div className="space-y-2">
              <Link 
                to="/inbox"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-navy-800 transition text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                <div className="flex items-center space-x-2">
                  <Inbox className="w-4 h-4 text-blue-600" />
                  <span>Go to Encrypted Inbox</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
              <Link 
                to="/modular-lab"
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-navy-800 transition text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                <div className="flex items-center space-x-2">
                  <Binary className="w-4 h-4 text-indigo-600" />
                  <span>Modular Arithmetic Lab</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Recent Activities */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-navy-900 rounded-2xl p-5 border border-slate-200 dark:border-navy-800 shadow-soft">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-800">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-navy-900 dark:text-white">Recent Security Audit Logs</h3>
              </div>
              <button 
                onClick={fetchStats}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-navy-800">
              {stats.recent_activities?.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No security activities logged yet.
                </div>
              ) : (
                stats.recent_activities.map((log) => (
                  <div key={log.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-navy-900 dark:text-white">{log.action}</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{log.details || 'System event'}</p>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        log.status === 'SUCCESS' 
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
                      }`}>
                        {log.status}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
