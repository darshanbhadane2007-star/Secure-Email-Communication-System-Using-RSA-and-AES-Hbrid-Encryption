import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('securemail_token'));
  const [loading, setLoading] = useState(true);

  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const sync = event => {
      if (event.type === 'storage' && event.key && event.key !== 'securemail_token') return;
      const next = localStorage.getItem('securemail_token');
      setUser(null);
      setUnavailable(false);
      setLoading(Boolean(next));
      setToken(next);
    };
    window.addEventListener('storage', sync);
    window.addEventListener('securemail:expired', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('securemail:expired', sync);
    };
  }, []);

  useEffect(() => {
    if (!token || user) {
      setLoading(false);
      return;
    }
    let active = true;
    const current = () => active && token === localStorage.getItem('securemail_token');
    api.get('/auth/me')
      .then(({ data }) => { if (current()) setUser(data.user); })
      .catch(() => { if (current()) setUnavailable(true); })
      .finally(() => { if (current()) setLoading(false); });
    return () => { active = false; };
  }, [token, user]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('securemail_token', newToken);
    setToken(newToken);
    setUser(userData);
    return res.data;
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('securemail_token', newToken);
    setToken(newToken);
    setUser(userData);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Ignore network errors on logout
    }
    if (token !== localStorage.getItem('securemail_token')) return;
    setUnavailable(false);
    localStorage.removeItem('securemail_token');
    // Clear session private keys
    sessionStorage.removeItem('securemail_priv_enc');
    sessionStorage.removeItem('securemail_priv_sig');
    setToken(null);
    setUser(null);
  };

  if (unavailable) {
    return (
      <main className="min-h-screen grid place-items-center p-5 bg-slate-50 text-navy-900">
        <section role="alert" className="max-w-sm space-y-4">
          <h1 className="text-xl font-bold">We couldn’t reach your mailbox</h1>
          <p>Check your connection and try again. Your session is still saved on this device.</p>
          <button onClick={() => window.location.reload()} className="rounded-lg bg-navy-900 text-white px-4 py-2">Try again</button>
          <button onClick={logout} className="ml-4 underline">Sign out</button>
        </section>
      </main>
    );
  }

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

