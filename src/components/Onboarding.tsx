// ============================================
// BloodLink - Onboarding Screens
// Role-specific onboarding flows
// ============================================

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BloodType } from '../types';

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

// ============================================
// Donor Onboarding
// ============================================
export function DonorOnboarding() {
  const { completeOnboarding, donorProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    setLoading(true);
    try {
      await completeOnboarding();
    } catch (e) {
      console.error('Onboarding error:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-background-dark p-4 sm:p-6">
      <div className="w-full max-w-lg">
        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full transition-colors ${
                s <= step ? 'bg-primary' : 'bg-white/10'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-primary">volunteer_activism</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome, Donor!</h1>
            <p className="text-slate-400 max-w-sm mx-auto">
              Thank you for joining BloodLink. Your donations can save up to 3 lives each time.
            </p>
            <button
              onClick={() => setStep(2)}
              className="w-full sm:w-auto px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-success/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-success">verified</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Your Blood Type</h1>
            <div className="bg-surface-card rounded-2xl p-6 border border-white/5">
              <div className="text-6xl font-bold text-primary mb-2">{donorProfile?.bloodType || 'O+'}</div>
              <p className="text-slate-400">This is set in your profile</p>
            </div>
            <p className="text-slate-400 text-sm max-w-sm mx-auto">
              You'll be matched with patients who need your blood type.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-3 text-slate-400 hover:text-white transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-warning/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-warning">notifications_active</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Stay Notified</h1>
            <p className="text-slate-400 max-w-sm mx-auto">
              We'll notify you when there's a blood request matching your type nearby.
            </p>
            <div className="bg-surface-card rounded-2xl p-4 border border-white/5 text-left space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded text-primary" />
                <span className="text-white">Emergency requests</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded text-primary" />
                <span className="text-white">Nearby blood drives</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded text-primary" />
                <span className="text-white">Reward campaigns</span>
              </label>
            </div>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-3 text-slate-400 hover:text-white transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleComplete}
                disabled={loading}
                className="px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {loading ? 'Finishing...' : 'Get Started'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Patient Onboarding
// ============================================
export function PatientOnboarding() {
  const { completeOnboarding } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    setLoading(true);
    try {
      await completeOnboarding();
    } catch (e) {
      console.error('Onboarding error:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-background-dark p-4 sm:p-6">
      <div className="w-full max-w-lg">
        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full transition-colors ${
                s <= step ? 'bg-primary' : 'bg-white/10'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-warning/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-warning">emergency</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome to BloodLink</h1>
            <p className="text-slate-400 max-w-sm mx-auto">
              You can request blood donations for yourself or others. Our network of donors is ready to help.
            </p>
            <button
              onClick={() => setStep(2)}
              className="w-full sm:w-auto px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-success/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-success">speed</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Quick Request Process</h1>
            <div className="bg-surface-card rounded-2xl p-4 border border-white/5 text-left space-y-4">
              <div className="flex items-start gap-3">
                <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-sm">1</span>
                </div>
                <div>
                  <p className="text-white font-medium">Create a Request</p>
                  <p className="text-slate-400 text-sm">Specify blood type, urgency, and location</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-sm">2</span>
                </div>
                <div>
                  <p className="text-white font-medium">Donors Get Notified</p>
                  <p className="text-slate-400 text-sm">Matching donors in your area are alerted</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-sm">3</span>
                </div>
                <div>
                  <p className="text-white font-medium">Track Responses</p>
                  <p className="text-slate-400 text-sm">See who's coming to help in real-time</p>
                </div>
              </div>
            </div>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-3 text-slate-400 hover:text-white transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleComplete}
                disabled={loading}
                className="px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {loading ? 'Finishing...' : 'Get Started'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Sponsor Onboarding
// ============================================
export function SponsorOnboarding() {
  const { completeOnboarding, sponsorProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    setLoading(true);
    try {
      await completeOnboarding();
    } catch (e) {
      console.error('Onboarding error:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-background-dark p-4 sm:p-6">
      <div className="w-full max-w-lg">
        {/* Progress */}
        <div className="flex gap-2 mb-8">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full transition-colors ${
                s <= step ? 'bg-primary' : 'bg-white/10'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-success/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-success">handshake</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Welcome, {sponsorProfile?.organizationName || 'Partner'}!
            </h1>
            <p className="text-slate-400 max-w-sm mx-auto">
              Thank you for supporting blood donation. Your campaigns motivate donors and save lives.
            </p>
            <button
              onClick={() => setStep(2)}
              className="w-full sm:w-auto px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="text-center space-y-6">
            <div className="size-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-5xl text-primary">campaign</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">Create Reward Campaigns</h1>
            <div className="bg-surface-card rounded-2xl p-4 border border-white/5 text-left space-y-4">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-success">check_circle</span>
                <span className="text-white">Offer rewards to incentivize donations</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-success">check_circle</span>
                <span className="text-white">Track campaign performance in real-time</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-success">check_circle</span>
                <span className="text-white">Build brand visibility in the community</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-success">check_circle</span>
                <span className="text-white">Support emergency blood requests</span>
              </div>
            </div>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setStep(1)}
                className="px-6 py-3 text-slate-400 hover:text-white transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleComplete}
                disabled={loading}
                className="px-8 py-3 bg-primary hover:bg-primary/90 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {loading ? 'Finishing...' : 'Get Started'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================
// Onboarding Router
// ============================================
interface OnboardingProps {
  role: 'donor' | 'patient' | 'sponsor';
}

export function Onboarding({ role }: OnboardingProps) {
  switch (role) {
    case 'donor':
      return <DonorOnboarding />;
    case 'patient':
      return <PatientOnboarding />;
    case 'sponsor':
      return <SponsorOnboarding />;
    default:
      return <PatientOnboarding />;
  }
}

export default Onboarding;
