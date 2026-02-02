// ============================================
// BloodLink - Register Page Component
// ============================================

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BloodType, IndustryCategory } from '../types';

type RoleType = 'donor' | 'patient' | 'sponsor';

interface RegisterPageProps {
  onSuccess: () => void;
  onLogin: () => void;
}

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const INDUSTRIES: IndustryCategory[] = [
  'Food & Beverage',
  'Retail & Shopping',
  'Health & Wellness',
  'Transportation',
  'Entertainment',
  'Other',
];

export function RegisterPage({ onSuccess, onLogin }: RegisterPageProps) {
  const { registerDonor, registerPatient, registerSponsor, error, clearError } = useAuth();
  
  const [step, setStep] = useState<'role' | 'form'>('role');
  const [selectedRole, setSelectedRole] = useState<RoleType | null>(null);
  const [loading, setLoading] = useState(false);

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // Donor specific
  const [bloodType, setBloodType] = useState<BloodType>('O+');
  const [location, setLocation] = useState('');

  // Sponsor specific
  const [organizationName, setOrganizationName] = useState('');
  const [industry, setIndustry] = useState<IndustryCategory>('Other');
  const [contactEmail, setContactEmail] = useState('');

  const handleRoleSelect = (role: RoleType) => {
    setSelectedRole(role);
    setStep('form');
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      switch (selectedRole) {
        case 'donor':
          await registerDonor({ email, password, name, phone, bloodType, location });
          break;
        case 'patient':
          await registerPatient({ email, password, name, phone });
          break;
        case 'sponsor':
          await registerSponsor({ email, password, organizationName, industry, contactEmail: contactEmail || email });
          break;
      }
      onSuccess();
    } catch (err) {
      // Error handled by context
    } finally {
      setLoading(false);
    }
  };

  if (step === 'role') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-dark p-6">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <div className="size-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-4xl text-primary">bloodtype</span>
            </div>
            <h1 className="text-3xl font-bold text-white">Join BloodLink</h1>
            <p className="text-slate-400 mt-2">Select your role to get started</p>
          </div>

          <div className="space-y-4">
            <button
              onClick={() => handleRoleSelect('donor')}
              className="w-full flex items-center gap-4 p-4 bg-surface-card rounded-xl border border-white/5 hover:border-primary/50 transition-all text-left"
            >
              <div className="size-12 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-primary">volunteer_activism</span>
              </div>
              <div>
                <h3 className="font-semibold text-white">Blood Donor</h3>
                <p className="text-sm text-slate-400">Register to donate blood and save lives</p>
              </div>
            </button>

            <button
              onClick={() => handleRoleSelect('patient')}
              className="w-full flex items-center gap-4 p-4 bg-surface-card rounded-xl border border-white/5 hover:border-primary/50 transition-all text-left"
            >
              <div className="size-12 rounded-full bg-warning/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-warning">emergency</span>
              </div>
              <div>
                <h3 className="font-semibold text-white">Patient / Requester</h3>
                <p className="text-sm text-slate-400">Request blood for yourself or others</p>
              </div>
            </button>

            <button
              onClick={() => handleRoleSelect('sponsor')}
              className="w-full flex items-center gap-4 p-4 bg-surface-card rounded-xl border border-white/5 hover:border-primary/50 transition-all text-left"
            >
              <div className="size-12 rounded-full bg-success/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-success">handshake</span>
              </div>
              <div>
                <h3 className="font-semibold text-white">Sponsor / Partner</h3>
                <p className="text-sm text-slate-400">Support donors with rewards and incentives</p>
              </div>
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-slate-400">
              Already have an account?{' '}
              <button onClick={onLogin} className="text-primary hover:underline font-medium">
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background-dark p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <button
            onClick={() => setStep('role')}
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-4"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            Change role
          </button>
          <h1 className="text-2xl font-bold text-white">
            Register as {selectedRole === 'donor' ? 'Donor' : selectedRole === 'patient' ? 'Patient' : 'Sponsor'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-primary/20 border border-primary/30 rounded-xl p-3 text-primary text-sm">
              {error}
            </div>
          )}

          {/* Sponsor: Organization Name */}
          {selectedRole === 'sponsor' && (
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Organization Name *</label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
                placeholder="Enter organization name"
                required
              />
            </div>
          )}

          {/* Donor/Patient: Name */}
          {selectedRole !== 'sponsor' && (
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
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
              className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
              placeholder="Enter your email"
              required
            />
          </div>

          {/* Phone for donor/patient */}
          {selectedRole !== 'sponsor' && (
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Phone Number *</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
                placeholder="Enter your phone number"
                required
              />
            </div>
          )}

          {/* Donor: Blood Type */}
          {selectedRole === 'donor' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Blood Type *</label>
                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setBloodType(type)}
                      className={`py-2 rounded-lg font-semibold transition-all ${
                        bloodType === type
                          ? 'bg-primary text-white'
                          : 'bg-surface-card border border-white/10 text-slate-400 hover:border-primary/50'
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
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
                  placeholder="City, State"
                  required
                />
              </div>
            </>
          )}

          {/* Sponsor: Industry */}
          {selectedRole === 'sponsor' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Industry *</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value as IndustryCategory)}
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Contact Email (optional)</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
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
              className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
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
              className="w-full px-4 py-3 bg-surface-card border border-white/10 rounded-xl text-white focus:border-primary focus:outline-none"
              placeholder="Confirm your password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-slate-400">
            Already have an account?{' '}
            <button onClick={onLogin} className="text-primary hover:underline font-medium">
              Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
