import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { KeyProvider } from './context/KeyContext';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import InboxPage from './pages/InboxPage';
import SentPage from './pages/SentPage';
import EmailDetailsPage from './pages/EmailDetailsPage';
import KeyManagementPage from './pages/KeyManagementPage';
import SecuritySettingsPage from './pages/SecuritySettingsPage';
import ModularLabPage from './pages/ModularLabPage';
import ProfilePage from './pages/ProfilePage';
import AppLayout from './components/AppLayout';

// Guard component requiring authentication
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950 text-slate-500">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold">Verifying cryptographic session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <KeyProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Protected SaaS Routes */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/inbox" element={<ProtectedRoute><InboxPage /></ProtectedRoute>} />
            <Route path="/sent" element={<ProtectedRoute><SentPage /></ProtectedRoute>} />
            <Route path="/message/:id" element={<ProtectedRoute><EmailDetailsPage /></ProtectedRoute>} />
            <Route path="/keys" element={<ProtectedRoute><KeyManagementPage /></ProtectedRoute>} />
            <Route path="/security" element={<ProtectedRoute><SecuritySettingsPage /></ProtectedRoute>} />
            <Route path="/modular-lab" element={<ProtectedRoute><ModularLabPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </KeyProvider>
    </AuthProvider>
  );
}
