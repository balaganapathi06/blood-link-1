// ============================================
// BloodLink - Role-Based Authentication Page
// Role-first auth flow: /auth/donor, /auth/requester, etc.
// ============================================

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BloodType, IndustryCategory, UserRole } from '../types';

// ============================================
// Types
// ============================================
type AuthMode = 'login' | 'register';
type AuthRole = 'donor' | 'patient' | 'sponsor' | 'admin';

interface RoleAuthPageProps {
  role: AuthRole;
  onSuccess: () => void;
  onBack: () => void;
}

interface RoleConfig {
  title: string;
  icon: string;
  color: string;
  bgColor: string;
  description: string;
  allowRegistration: boolean;
}

// ============================================
// Role Configuration
// ============================================
const ROLE_CONFIG: Record<AuthRole, RoleConfig> = {
  donor: {
    title: 'Donor',
    icon: 'volunteer_activism',
    color: 'text-primary',
    bgColor: 'bg-primary/20',
    description: 'Save lives by donating blood',
    allowRegistration: true,
  },
  patient: {
    title: 'Requester',
    icon: 'emergency',
    color: 'text-warning',
    bgColor: 'bg-warning/20',
    description: 'Request blood for yourself or others',
    allowRegistration: true,
  },
  sponsor: {
    title: 'Sponsor',
    icon: 'handshake',
    color: 'text-success',
    bgColor: 'bg-success/20',
    description: 'Support donors with rewards',
    allowRegistration: true,
  },
  admin: {
    title: 'Admin',
    icon: 'admin_panel_settings',
    color: 'text-info',
    bgColor: 'bg-info/20',
    description: 'System administration',
    allowRegistration: false, // Admin login only
  },
};

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const INDUSTRIES: IndustryCategory[] = [
  'Food & Beverage',
  'Retail & Shopping',
  'Health & Wellness',
  'Transportation',
  'Entertainment',
  'Other',
];

// ============================================
// Role Auth Page Component
// ============================================
export function RoleAuthPage({ role, onSuccess, onBack }: RoleAuthPageProps) {
  const { 
    signInWithRoleVerification, 
    resetPassword, 
    registerDonor, 
    registerPatient, 
    registerSponsor,
    error, 
    clearError,
    user,
  } = useAuth();

  const config = ROLE_CONFIG[role];
  const [mode, setMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [roleMismatchError, setRoleMismatchError] = useState<string | null>(null);

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Donor specific
  const [bloodType, setBloodType] = useState<BloodType>('O+');
  const [location, setLocation] = useState('');

  // Sponsor specific
  const [organizationName, setOrganizationName] = useState('');
  const [industry, setIndustry] = useState<IndustryCategory>('Other');
  const [contactEmail, setContactEmail] = useState('');

  // Map auth role to user role
  const getUserRole = (): 'donor' | 'patient' | 'sponsor' | 'admin' => {
    return role === 'patient' ? 'patient' : role;
  };

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    clearError();
    setRoleMismatchError(null);
  };

  // ============================================
  // Login Handler with Role Verification
  // ============================================
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setRoleMismatchError(null);
    setLoading(true);

    try {
      console.log('[RoleAuth] Attempting login for role:', getUserRole());
      // Use role-verified sign in to ensure user's role matches the selected entry point
      await signInWithRoleVerification(email, password, getUserRole(), rememberMe);
      console.log('[RoleAuth] Login successful, calling onSuccess');
      onSuccess();
    } catch (err: any) {
      console.error('[RoleAuth] Login failed:', err.message);
      // Display user-friendly error messages
      const errorMessage = err.message || 'Failed to sign in. Please try again.';
      if (errorMessage.includes('registered as') || 
          errorMessage.includes('profile not found') ||
          errorMessage.includes('Failed to load')) {
        setRoleMismatchError(errorMessage);
      } else if (errorMessage.includes('auth/user-not-found') || 
                 errorMessage.includes('auth/wrong-password') ||
                 errorMessage.includes('auth/invalid-credential')) {
        setRoleMismatchError('Invalid email or password. Please check your credentials.');
      } else if (errorMessage.includes('auth/too-many-requests')) {
        setRoleMismatchError('Too many failed attempts. Please try again later.');
      } else {
        setRoleMismatchError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // Register Handler
  // ============================================
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setRoleMismatchError(null);

    if (password !== confirmPassword) {
      setRoleMismatchError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setRoleMismatchError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      switch (role) {
        case 'donor':
          await registerDonor({ email, password, name, phone, bloodType, location });
          break;
        case 'patient':
          await registerPatient({ email, password, name, phone });
          break;
        case 'sponsor':
          await registerSponsor({ 
            email, 
            password, 
            organizationName, 
            industry, 
            contactEmail: contactEmail || email 
          });
          break;
        case 'admin':
          // Admin registration not allowed via UI
          setRoleMismatchError('Admin registration is not available');
          return;
      }
      onSuccess();
    } catch (err: any) {
      // Error handled by context
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // Password Reset Handler
  // ============================================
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

  // ============================================
  // Password Reset View
  // ============================================
  if (showReset) {
    return (
      <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-background-dark p-4 sm:p-6">
        <div className="w-full max-w-md">
          {/* Back Button */}
          <button
            onClick={() => { setShowReset(false); setResetSent(false); }}
            className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors"
          >
            <span className="material-symbols-outlined text-xl">arrow_back</span>
            <span>Back to Login</span>
          </button>

          {/* Header */}
          <div className="text-center mb-8">
            <div className={`size-16 sm:size-20 rounded-full ${config.bgColor} flex items-center justify-center mx-auto mb-4`}>
              <span className={`material-symbols-outlined text-3xl sm:text-4xl ${config.color}`}>lock_reset</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Reset Password</h1>
            <p className="text-slate-400 mt-2 text-sm sm:text-base">Enter your email to receive a reset link</p>
          </div>

          {resetSent ? (
            <div className="bg-success/20 border border-success/30 rounded-xl p-4 sm:p-6 text-center">
              <span className="material-symbols-outlined text-success text-4xl mb-3">check_circle</span>
              <p className="text-success font-medium">Password reset email sent!</p>
              <p className="text-slate-400 text-sm mt-2">Check your inbox for instructions.</p>
              <button
                onClick={() => { setShowReset(false); setResetSent(false); }}
                className="mt-4 text-primary hover:underline font-medium"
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
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                  placeholder="Enter your email"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ============================================
  // Main Auth View (Login/Register)
  // ============================================
  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-background-dark p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors"
        >
          <span className="material-symbols-outlined text-xl">arrow_back</span>
          <span>Back to roles</span>
        </button>

        {/* Header with Role Icon */}
        <div className="text-center mb-6 sm:mb-8">
          <div className={`size-16 sm:size-20 rounded-full ${config.bgColor} flex items-center justify-center mx-auto mb-4 ring-4 ring-white/5`}>
            <span className={`material-symbols-outlined text-3xl sm:text-4xl ${config.color}`}>{config.icon}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            {config.title} {mode === 'login' ? 'Login' : 'Registration'}
          </h1>
          <p className="text-slate-400 mt-2 text-sm sm:text-base">{config.description}</p>
        </div>

        {/* Mode Toggle Tabs (if registration allowed) */}
        {config.allowRegistration && (
          <div className="flex bg-surface-card rounded-xl p-1 mb-6">
            <button
              onClick={() => switchMode('login')}
              className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm transition-all ${
                mode === 'login'
                  ? 'bg-primary text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => switchMode('register')}
              className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm transition-all ${
                mode === 'register'
                  ? 'bg-primary text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Error Display */}
        {(error || roleMismatchError) && (
          <div className="bg-primary/20 border border-primary/30 rounded-xl p-3 text-primary text-sm mb-4">
            {roleMismatchError || error}
          </div>
        )}

        {/* Login Form */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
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
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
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
              className="w-full py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-all disabled:opacity-50 active:scale-[0.98] shadow-lg shadow-primary/20"
            >
              {loading ? 'Signing in...' : `Sign In as ${config.title}`}
            </button>
          </form>
        )}

        {/* Register Form */}
        {mode === 'register' && config.allowRegistration && (
          <form onSubmit={handleRegister} className="space-y-4">
            {/* Sponsor: Organization Name */}
            {role === 'sponsor' && (
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Organization Name *</label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                  placeholder="Enter organization name"
                  required
                />
              </div>
            )}

            {/* Donor/Patient: Name */}
            {role !== 'sponsor' && (
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Full Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                  placeholder="Enter your full name"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                placeholder="Enter your email"
                required
              />
            </div>

            {/* Phone for donor/patient */}
            {role !== 'sponsor' && (
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Phone Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                  placeholder="Enter your phone number"
                  required
                />
              </div>
            )}

            {/* Donor: Blood Type */}
            {role === 'donor' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Blood Type *</label>
                  <div className="grid grid-cols-4 gap-2">
                    {BLOOD_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setBloodType(type)}
                        className={`py-2.5 rounded-lg font-semibold text-sm transition-all ${
                          bloodType === type
                            ? 'bg-primary text-white shadow-lg'
                            : 'bg-surface-card border border-white/10 text-slate-400 hover:border-primary/50 hover:text-white'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Location *</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                    placeholder="City, State"
                    required
                  />
                </div>
              </>
            )}

            {/* Sponsor: Industry */}
            {role === 'sponsor' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Industry *</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value as IndustryCategory)}
                    className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind} className="bg-surface-card">{ind}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-2">Contact Email (optional)</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                    placeholder="Contact email (defaults to account email)"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Password *</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                placeholder="Create a password (min 6 characters)"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Confirm Password *</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none transition-colors"
                placeholder="Confirm your password"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-all disabled:opacity-50 active:scale-[0.98] shadow-lg shadow-primary/20"
            >
              {loading ? 'Creating Account...' : `Register as ${config.title}`}
            </button>
          </form>
        )}

        {/* Admin Test Credentials Hint */}
        {role === 'admin' && (
          <div className="mt-6 p-4 bg-surface-card/50 rounded-xl border border-white/5">
            <p className="text-xs text-slate-500 text-center">
              <span className="text-slate-400 font-medium">Test Admin Credentials:</span><br />
              admin@bloodlink.com / BloodLink@Admin2024
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-slate-500 text-xs sm:text-sm">
            By continuing, you agree to BloodLink's Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}

export default RoleAuthPage;
