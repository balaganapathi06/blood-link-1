// ============================================
// BloodLink - Login Page Component
// ============================================

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

interface LoginPageProps {
  onSuccess: () => void;
  onRegister: () => void;
}

export function LoginPage({ onSuccess, onRegister }: LoginPageProps) {
  const { signIn, resetPassword, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLoading(true);
    
    try {
      await signIn(email, password, rememberMe);
      onSuccess();
    } catch (err) {
      // Error handled by context
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLoading(true);
    
    try {
      await resetPassword(email);
      setResetSent(true);
    } catch (err) {
      // Error handled by context
    } finally {
      setLoading(false);
    }
  };

  if (showReset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-dark p-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="size-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-4xl text-primary">bloodtype</span>
            </div>
            <h1 className="text-3xl font-bold text-white">Reset Password</h1>
            <p className="text-slate-400 mt-2">Enter your email to receive a reset link</p>
          </div>

          {resetSent ? (
            <div className="bg-success/20 border border-success/30 rounded-xl p-4 text-center">
              <span className="material-symbols-outlined text-success text-3xl mb-2">check_circle</span>
              <p className="text-success">Password reset email sent!</p>
              <p className="text-slate-400 text-sm mt-2">Check your inbox for instructions.</p>
              <button
                onClick={() => { setShowReset(false); setResetSent(false); }}
                className="mt-4 text-primary hover:underline"
              >
                Back to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              {error && (
                <div className="bg-primary/20 border border-primary/30 rounded-xl p-3 text-primary text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
                  placeholder="Enter your email"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => setShowReset(false)}
                className="w-full py-3 text-slate-400 hover:text-white transition-colors"
              >
                Back to Login
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background-dark p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="size-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-4xl text-primary">bloodtype</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Welcome Back</h1>
          <p className="text-slate-400 mt-2">Sign in to BloodLink</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-primary/20 border border-primary/30 rounded-xl p-3 text-primary text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
              placeholder="Enter your email"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
              placeholder="Enter your password"
              required
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-surface-card text-primary focus:ring-primary"
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => setShowReset(true)}
              className="text-sm text-primary hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-slate-400">
            Don't have an account?{' '}
            <button onClick={onRegister} className="text-primary hover:underline font-medium">
              Register
            </button>
          </p>
        </div>

        {/* Test Admin Hint */}
        <div className="mt-8 p-4 bg-surface-card rounded-xl border border-white/5">
          <p className="text-xs text-slate-500 text-center">
            <span className="text-slate-400 font-medium">Test Admin:</span><br />
            admin@bloodlink.com / BloodLink@Admin2024
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
