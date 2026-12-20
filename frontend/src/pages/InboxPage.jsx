import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Inbox, 
  Search, 
  Lock, 
  RefreshCw, 
  Mail, 
  MailOpen, 
  ShieldCheck, 
  Trash2, 
  Filter 
} from 'lucide-react';
import api from '../services/api';

export default function InboxPage() {
  const [messages, setMessages] = useState([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterUnread, setFilterUnread] = useState(false);
  const navigate = useNavigate();

  const fetchInbox = async () => {
    setFailed(false);
    setLoading(true);
    try {
      const res = await api.get('/messages/inbox');
      setMessages(res.data.messages || []);
    } catch (err) {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInbox();
  }, []);

  const filtered = messages.filter((msg) => {
    const matchesSearch = 
      (msg.sender_email && msg.sender_email.toLowerCase().includes(search.toLowerCase())) ||
      (msg.sender_name && msg.sender_name.toLowerCase().includes(search.toLowerCase()));
    const matchesFilter = filterUnread ? !msg.is_read : true;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-navy-800">
        <div>
          <h1 className="text-xl font-bold text-navy-900 dark:text-white flex items-center space-x-2">
            <Inbox className="w-5 h-5 text-blue-600" />
            <span>Encrypted Inbox</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Messages are stored encrypted on the server. Unlock with your private key to view.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sender..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-navy-700 bg-white dark:bg-navy-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={() => setFilterUnread(!filterUnread)}
            className={`p-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition ${
              filterUnread
                ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/40 dark:border-blue-800 dark:text-blue-300'
                : 'bg-white border-slate-200 text-slate-600 dark:bg-navy-900 dark:border-navy-800 dark:text-slate-300'
            }`}
            title="Filter Unread"
          >
            <Filter className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Unread</span>
          </button>

          <button
            onClick={fetchInbox}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 shadow-sm transition"
            title="Refresh Inbox"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Messages List Card */}
      <div className="bg-white dark:bg-navy-900 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-card overflow-hidden">
        {failed ? (
          <div role="alert" className="p-6 text-center text-sm text-slate-600 dark:text-slate-300">
            We couldn’t load your messages. <button type="button" className="underline font-medium" onClick={fetchInbox}>Try again</button>
          </div>
        ) : loading ? (
          <div className="py-16 text-center text-xs text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
            <span>Retrieving zero-knowledge envelopes...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-400">
            <Inbox className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
            <span>No messages found in your encrypted inbox.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-navy-800">
            {filtered.map((msg) => (
              <div
                key={msg.id}
                onClick={() => navigate(`/message/${msg.id}`)}
                className={`flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-navy-800/60 transition ${
                  !msg.is_read ? 'bg-blue-50/30 dark:bg-blue-950/20' : ''
                }`}
              >
                <div className="flex items-center space-x-3 truncate">
                  <div className="shrink-0 text-slate-400">
                    {!msg.is_read ? (
                      <Mail className="w-4 h-4 text-blue-600 fill-blue-600/20" />
                    ) : (
                      <MailOpen className="w-4 h-4 text-slate-400" />
                    )}
                  </div>

                  <div className="truncate">
                    <div className="flex items-center space-x-2">
                      <span className={`text-xs ${!msg.is_read ? 'font-bold text-navy-950 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                        {msg.sender_name || msg.sender_email}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate hidden sm:inline">
                        &lt;{msg.sender_email}&gt;
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className={`text-xs truncate ${!msg.is_read ? 'font-semibold text-navy-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                        Encrypted subject
                      </span>
                      <span className="inline-flex items-center text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.2 rounded font-mono">
                        <Lock className="w-2.5 h-2.5 mr-0.5" />
                        AES-256-GCM
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0 text-right ml-4">
                  <span className="text-[11px] text-slate-400">
                    {msg.sent_at ? new Date(msg.sent_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                  </span>
                  <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <ShieldCheck className="w-3 h-3 mr-1" />
                    Signed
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

