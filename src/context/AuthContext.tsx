// ============================================
// BloodLink - Auth Context
// Provides authentication state throughout app
// ============================================

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { 
  User, 
  Donor, 
  Patient, 
  Sponsor, 
  UserRole,
  DonorRegistrationData,
  PatientRegistrationData,
  SponsorRegistrationData,
  AdminRegistrationData,
} from '../types';
import {
  onAuthStateChange,
  getUserProfile,
  getDonorProfile,
  getPatientProfile,
  getSponsorProfile,
  signIn as authSignIn,
  logOut as authLogOut,
  resetPassword as authResetPassword,
  registerDonor as authRegisterDonor,
  registerPatient as authRegisterPatient,
  registerSponsor as authRegisterSponsor,
  registerAdmin as authRegisterAdmin,
  checkOnboardingStatus,
  completeOnboarding as authCompleteOnboarding,
} from '../services';

// ============================================
// Context Types
// ============================================
interface AuthContextType {
  // State
  firebaseUser: FirebaseUser | null;
  user: User | null;
  donorProfile: Donor | null;
  patientProfile: Patient | null;
  sponsorProfile: Sponsor | null;
  loading: boolean;
  error: string | null;
  needsOnboarding: boolean;

  // Auth Methods
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signInWithRoleVerification: (email: string, password: string, expectedRole: UserRole, rememberMe?: boolean) => Promise<void>;
  logOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;

  // Registration Methods
  registerDonor: (data: DonorRegistrationData) => Promise<void>;
  registerPatient: (data: PatientRegistrationData) => Promise<void>;
  registerSponsor: (data: SponsorRegistrationData) => Promise<void>;
  registerAdmin: (data: AdminRegistrationData) => Promise<void>;

  // Onboarding
  completeOnboarding: () => Promise<void>;

  // Utility Methods
  refreshProfile: () => Promise<void>;
  clearError: () => void;
}

// Create Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================
// Auth Provider Component
// ============================================
export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [donorProfile, setDonorProfile] = useState<Donor | null>(null);
  const [patientProfile, setPatientProfile] = useState<Patient | null>(null);
  const [sponsorProfile, setSponsorProfile] = useState<Sponsor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  // Load user profile based on role
  const loadUserProfile = async (firebaseUser: FirebaseUser) => {
    console.log('[Auth] Loading user profile for UID:', firebaseUser.uid);
    try {
      const userProfile = await getUserProfile(firebaseUser.uid);
      console.log('[Auth] User profile result:', userProfile ? `role=${userProfile.role}, onboarding=${userProfile.isOnboardingComplete}` : 'null');
      setUser(userProfile);

      if (userProfile) {
        // Check onboarding status - admin always skips onboarding
        const needsOnboard = userProfile.role !== 'admin' && !userProfile.isOnboardingComplete;
        console.log('[Auth] Needs onboarding:', needsOnboard);
        setNeedsOnboarding(needsOnboard);

        // Load role-specific profile (may not exist yet if user is still onboarding)
        try {
          switch (userProfile.role) {
            case 'donor':
              const donor = await getDonorProfile(firebaseUser.uid);
              console.log('[Auth] Donor profile loaded:', donor ? 'exists' : 'null');
              setDonorProfile(donor);
              break;
            case 'patient':
              const patient = await getPatientProfile(firebaseUser.uid);
              console.log('[Auth] Patient profile loaded:', patient ? 'exists' : 'null');
              setPatientProfile(patient);
              break;
            case 'sponsor':
              const sponsor = await getSponsorProfile(firebaseUser.uid);
              console.log('[Auth] Sponsor profile loaded:', sponsor ? 'exists' : 'null');
              setSponsorProfile(sponsor);
              break;
            case 'admin':
              console.log('[Auth] Admin user - no role-specific profile needed');
              // Admin doesn't have a separate profile
              break;
          }
        } catch (roleProfileErr) {
          // Role-specific profile may not exist yet (during onboarding)
          console.warn('[Auth] Could not load role-specific profile (may not exist yet):', roleProfileErr);
          // Don't fail the whole login for this
        }
      } else {
        console.warn('[Auth] No user profile found - user may need to complete registration');
        setNeedsOnboarding(false);
      }
    } catch (err) {
      console.error('[Auth] Error loading user profile:', err);
      setError('Failed to load user profile. Please try logging in again.');
      // Don't throw - let the UI handle this gracefully
    }
  };

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChange(async (firebaseUser) => {
      console.log('[Auth] Auth state changed:', firebaseUser ? `UID=${firebaseUser.uid}` : 'null');
      setFirebaseUser(firebaseUser);

      if (firebaseUser) {
        try {
          await loadUserProfile(firebaseUser);
        } catch (err) {
          console.error('[Auth] Error loading profile in auth state change:', err);
        }
      } else {
        // Clear all state on logout
        console.log('[Auth] User logged out - clearing state');
        setUser(null);
        setDonorProfile(null);
        setPatientProfile(null);
        setSponsorProfile(null);
        setNeedsOnboarding(false);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sign In with optional remember me
  const signIn = async (email: string, password: string, rememberMe: boolean = true) => {
    try {
      setError(null);
      // Don't set loading here - let onAuthStateChange handle it
      await authSignIn(email, password, rememberMe);
      // The onAuthStateChange will handle loading state
    } catch (err: any) {
      setError(err.message || 'Failed to sign in');
      setLoading(false);
      throw err;
    }
  };

  // Sign In with Role Verification - ensures user's role matches expected role
  const signInWithRoleVerification = async (
    email: string, 
    password: string, 
    expectedRole: UserRole,
    rememberMe: boolean = true
  ) => {
    try {
      setError(null);
      setLoading(true);
      console.log('[Auth] Starting sign in with role verification for role:', expectedRole);
      
      const credential = await authSignIn(email, password, rememberMe);
      console.log('[Auth] Firebase Auth succeeded, UID:', credential.user.uid);
      
      // Get user profile to verify role
      let userProfile: User | null = null;
      try {
        userProfile = await getUserProfile(credential.user.uid);
        console.log('[Auth] User profile fetched:', userProfile ? `role=${userProfile.role}, onboarding=${userProfile.isOnboardingComplete}` : 'null');
      } catch (profileErr: any) {
        console.error('[Auth] Failed to fetch user profile:', profileErr);
        await authLogOut();
        setLoading(false);
        throw new Error('Failed to load user profile. Please try again or contact support.');
      }
      
      if (!userProfile) {
        console.error('[Auth] User profile not found in Firestore');
        await authLogOut();
        setLoading(false);
        throw new Error('User profile not found. Your account may not be fully set up. Please contact support.');
      }

      // Map 'patient' role to match 'requester' entry point
      const normalizedExpectedRole = expectedRole === 'patient' ? 'patient' : expectedRole;
      const normalizedActualRole = userProfile.role;
      
      console.log('[Auth] Role check - Expected:', normalizedExpectedRole, 'Actual:', normalizedActualRole);

      if (normalizedActualRole !== normalizedExpectedRole) {
        console.warn('[Auth] Role mismatch detected, logging out');
        await authLogOut();
        setLoading(false);
        const roleLabels: Record<UserRole, string> = {
          donor: 'Donor',
          patient: 'Requester',
          sponsor: 'Sponsor',
          admin: 'Admin',
        };
        throw new Error(
          `This account is registered as a ${roleLabels[normalizedActualRole]}. ` +
          `Please use the ${roleLabels[normalizedActualRole]} login instead.`
        );
      }

      console.log('[Auth] Role verification passed, setting user state directly');
      
      // Directly set user state to avoid race conditions with onAuthStateChange
      setFirebaseUser(credential.user);
      setUser(userProfile);
      
      // Set onboarding status
      const needsOnboard = userProfile.role !== 'admin' && !userProfile.isOnboardingComplete;
      console.log('[Auth] Setting needsOnboarding:', needsOnboard);
      setNeedsOnboarding(needsOnboard);
      
      // Load role-specific profile
      try {
        switch (userProfile.role) {
          case 'donor':
            const donor = await getDonorProfile(credential.user.uid);
            console.log('[Auth] Donor profile loaded:', donor ? 'exists' : 'null');
            setDonorProfile(donor);
            break;
          case 'patient':
            const patient = await getPatientProfile(credential.user.uid);
            console.log('[Auth] Patient profile loaded:', patient ? 'exists' : 'null');
            setPatientProfile(patient);
            break;
          case 'sponsor':
            const sponsor = await getSponsorProfile(credential.user.uid);
            console.log('[Auth] Sponsor profile loaded:', sponsor ? 'exists' : 'null');
            setSponsorProfile(sponsor);
            break;
          case 'admin':
            console.log('[Auth] Admin user - no role-specific profile needed');
            break;
        }
      } catch (roleProfileErr) {
        console.warn('[Auth] Could not load role-specific profile:', roleProfileErr);
        // Non-fatal - profile might not exist yet during onboarding
      }
      
      setLoading(false);
      console.log('[Auth] Sign in complete, user state set');
      
    } catch (err: any) {
      console.error('[Auth] Sign in with role verification failed:', err.message);
      setError(err.message || 'Failed to sign in');
      setLoading(false);
      throw err;
    }
  };

  // Log Out
  const logOut = async () => {
    try {
      setLoading(true);
      setError(null);
      await authLogOut();
      setUser(null);
      setDonorProfile(null);
      setPatientProfile(null);
      setSponsorProfile(null);
      setNeedsOnboarding(false);
    } catch (err: any) {
      setError(err.message || 'Failed to log out');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Reset Password
  const resetPassword = async (email: string) => {
    try {
      setLoading(true);
      setError(null);
      await authResetPassword(email);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset email');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Register Donor
  const registerDonor = async (data: DonorRegistrationData) => {
    try {
      setError(null);
      await authRegisterDonor(data);
      // onAuthStateChange will handle loading state
    } catch (err: any) {
      setError(err.message || 'Failed to register');
      throw err;
    }
  };

  // Register Patient
  const registerPatient = async (data: PatientRegistrationData) => {
    try {
      setError(null);
      await authRegisterPatient(data);
      // onAuthStateChange will handle loading state
    } catch (err: any) {
      setError(err.message || 'Failed to register');
      throw err;
    }
  };

  // Register Sponsor
  const registerSponsor = async (data: SponsorRegistrationData) => {
    try {
      setError(null);
      await authRegisterSponsor(data);
      // onAuthStateChange will handle loading state
    } catch (err: any) {
      setError(err.message || 'Failed to register');
      throw err;
    }
  };

  // Register Admin
  const registerAdmin = async (data: AdminRegistrationData) => {
    try {
      setError(null);
      await authRegisterAdmin(data);
      // onAuthStateChange will handle loading state
    } catch (err: any) {
      setError(err.message || 'Failed to register');
      throw err;
    }
  };

  // Refresh Profile
  const refreshProfile = async () => {
    if (firebaseUser) {
      await loadUserProfile(firebaseUser);
    }
  };

  // Complete Onboarding
  const completeOnboarding = async () => {
    if (!user) return;
    try {
      setLoading(true);
      await authCompleteOnboarding(user.id);
      setNeedsOnboarding(false);
      // Refresh profile to get updated data
      if (firebaseUser) {
        await loadUserProfile(firebaseUser);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to complete onboarding');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Clear Error
  const clearError = () => setError(null);

  const value: AuthContextType = {
    firebaseUser,
    user,
    donorProfile,
    patientProfile,
    sponsorProfile,
    loading,
    error,
    needsOnboarding,
    signIn,
    signInWithRoleVerification,
    logOut,
    resetPassword,
    registerDonor,
    registerPatient,
    registerSponsor,
    registerAdmin,
    completeOnboarding,
    refreshProfile,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ============================================
// useAuth Hook
// ============================================
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// ============================================
// Role-based access hook
// ============================================
export function useRequireAuth(allowedRoles?: UserRole[]) {
  const { user, loading, needsOnboarding } = useAuth();

  const isAuthorized = (): boolean => {
    if (!user) return false;
    if (!allowedRoles) return true;
    return allowedRoles.includes(user.role);
  };

  return {
    user,
    loading,
    needsOnboarding,
    isAuthorized: isAuthorized(),
  };
}
