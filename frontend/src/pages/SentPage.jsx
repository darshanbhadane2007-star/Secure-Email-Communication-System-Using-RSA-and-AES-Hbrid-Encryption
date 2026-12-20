import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Search, Lock, RefreshCw, CheckCircle2, ShieldCheck } from 'lucide-react';
import api from '../services/api';

export default function SentPage() {
  const [messages, setMessages] = useState([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const fetchSent = async () => {
    setFailed(false);
    setLoading(true);
    try {
      const res = await api.get('/messages/sent');
      setMessages(res.data.messages || []);
    } catch (err) {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSent();
  }, []);

  const filtered = messages.filter((msg) => {
    return (
      (msg.receiver_email && msg.receiver_email.toLowerCase().includes(search.toLowerCase())) ||
      (msg.receiver_name && msg.receiver_name.toLowerCase().includes(search.toLowerCase()))
    );
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-navy-800">
        <div>
          <h1 className="text-xl font-bold text-navy-900 dark:text-white flex items-center space-x-2">
            <Send className="w-5 h-5 text-indigo-600" />
            <span>Sent Messages</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Encrypted messages dispatched to other SecureMail participants.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipient..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={fetchSent}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 shadow-sm transition"
            title="Refresh Sent"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Messages List Card */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-card overflow-hidden">
        {failed ? (
          <div role="alert" className="p-6 text-center text-sm text-slate-600 dark:text-slate-300">
            We couldn’t load your messages. <button type="button" className="underline font-medium" onClick={fetchSent}>Try again</button>
          </div>
        ) : loading ? (
          <div className="py-16 text-center text-xs text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
            <span>Loading dispatched messages...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">
            <Send className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <span>No sent messages found.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-navy-800">
            {filtered.map((msg) => (
              <div
                key={msg.id}
                onClick={() => navigate(`/message/${msg.id}`)}
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-navy-800/60 transition"
              >
                <div className="flex items-center space-x-3 truncate">
                  <div className="shrink-0 text-indigo-500">
                    <Send className="w-4 h-4" />
                  </div>

                  <div className="truncate">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold text-navy-950 dark:text-white">
                        To: {msg.receiver_name || msg.receiver_email}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                        &lt;{msg.receiver_email}&gt;
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        Encrypted subject
                      </span>
                      <span className="inline-flex items-center text-[10px] text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-1.5 py-0.2 rounded font-mono">
                        <Lock className="w-2.5 h-2.5 mr-0.5" />
                        RSA-OAEP
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0 text-right ml-4">
                  <span className="text-[11px] text-slate-400">
                    {msg.sent_at ? new Date(msg.sent_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                  </span>
                  <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Delivered
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

