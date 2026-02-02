// ============================================
// BloodLink - Authentication Service
// Handles all auth operations with Firebase Auth
// Firebase v9+ Modular SDK
// ============================================

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  User as FirebaseUser,
  UserCredential,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  sendEmailVerification,
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  collection,
  serverTimestamp, 
  Timestamp,
  DocumentSnapshot,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';
import {
  User,
  UserRole,
  DonorRegistrationData,
  PatientRegistrationData,
  SponsorRegistrationData,
  AdminRegistrationData,
  Donor,
  Patient,
  Sponsor,
  BloodType,
  HealthCriteria,
  IndustryCategory,
} from '../types';

// ============================================
// Unified Auth API Types
// ============================================
export interface RegisterUserData {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: UserRole;
  // Role-specific fields
  bloodType?: BloodType;
  location?: string;
  organizationName?: string;
  industry?: IndustryCategory;
  contactEmail?: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
  needsOnboarding?: boolean;
}

// ============================================
// Auth State Observer
// ============================================
export function onAuthStateChange(callback: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ============================================
// Get Current User
// ============================================
export function getCurrentUser(): FirebaseUser | null {
  return auth.currentUser;
}

// ============================================
// Set Session Persistence
// ============================================
export async function setAuthPersistence(rememberMe: boolean = true): Promise<void> {
  const persistence = rememberMe ? browserLocalPersistence : browserSessionPersistence;
  await setPersistence(auth, persistence);
}

// ============================================
// Sign In with Persistence Option
// ============================================
export async function signIn(
  email: string, 
  password: string, 
  rememberMe: boolean = true
): Promise<UserCredential> {
  console.log('[Service] signIn called for email:', email);
  // Set persistence before signing in
  await setAuthPersistence(rememberMe);
  const credential = await signInWithEmailAndPassword(auth, email, password);
  console.log('[Service] signIn successful, UID:', credential.user.uid);
  
  // Update last login timestamp (don't fail if doc doesn't exist)
  try {
    const userRef = doc(db, COLLECTIONS.USERS, credential.user.uid);
    const userDoc = await getDoc(userRef);
    console.log('[Service] signIn - user doc exists:', userDoc.exists());
    if (userDoc.exists()) {
      await updateDoc(userRef, {
        lastLoginAt: serverTimestamp(),
      });
      console.log('[Service] signIn - updated lastLoginAt');
    }
  } catch (err) {
    console.warn('[Service] Could not update last login timestamp:', err);
  }
  
  return credential;
}

// ============================================
// Sign Out
// ============================================
export async function logOut(): Promise<void> {
  return signOut(auth);
}

// ============================================
// Password Reset
// ============================================
export async function resetPassword(email: string): Promise<void> {
  return sendPasswordResetEmail(auth, email);
}

// ============================================
// Get User Profile from Firestore
// ============================================
export async function getUserProfile(userId: string): Promise<User | null> {
  console.log('[Service] getUserProfile called for userId:', userId);
  try {
    const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, userId));
    console.log('[Service] getUserProfile - doc exists:', userDoc.exists());
    
    if (!userDoc.exists()) {
      console.warn('[Service] getUserProfile - No document found for userId:', userId);
      return null;
    }
    
    const data = userDoc.data();
    console.log('[Service] getUserProfile - data:', { role: data.role, isOnboardingComplete: data.isOnboardingComplete });
    
    return {
      id: userDoc.id,
      email: data.email,
      phone: data.phone || '',
      name: data.name,
      role: data.role,
      isOnboardingComplete: data.isOnboardingComplete ?? false,
      isActive: data.isActive ?? true,
      lastLoginAt: data.lastLoginAt?.toDate() || null,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  } catch (err: any) {
    console.error('[Service] getUserProfile - Error reading Firestore:', err.code, err.message);
    throw err; // Re-throw so caller can handle
  }
}

// ============================================
// Check if User Needs Onboarding
// ============================================
export async function checkOnboardingStatus(userId: string): Promise<{
  needsOnboarding: boolean;
  role: UserRole | null;
}> {
  const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, userId));
  if (!userDoc.exists()) {
    return { needsOnboarding: true, role: null };
  }
  
  const data = userDoc.data();
  return {
    needsOnboarding: !(data.isOnboardingComplete ?? false),
    role: data.role as UserRole,
  };
}

// ============================================
// Complete Onboarding
// ============================================
export async function completeOnboarding(userId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
    isOnboardingComplete: true,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Get Role-Specific Profile
// ============================================
export async function getDonorProfile(userId: string): Promise<Donor | null> {
  const donorDoc = await getDoc(doc(db, COLLECTIONS.DONORS, userId));
  if (!donorDoc.exists()) return null;
  
  const data = donorDoc.data();
  return {
    id: donorDoc.id,
    userId: data.userId,
    bloodType: data.bloodType,
    location: data.location,
    isAvailable: data.isAvailable,
    isVerified: data.isVerified,
    status: data.status,
    reliabilityScore: data.reliabilityScore,
    donorTier: data.donorTier,
    totalDonations: data.totalDonations,
    livesSaved: data.livesSaved,
    lastDonationDate: data.lastDonationDate?.toDate() || null,
    nextEligibleDate: data.nextEligibleDate?.toDate() || null,
    points: data.points,
    healthCriteria: data.healthCriteria,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

export async function getPatientProfile(userId: string): Promise<Patient | null> {
  const patientDoc = await getDoc(doc(db, COLLECTIONS.PATIENTS, userId));
  if (!patientDoc.exists()) return null;
  
  const data = patientDoc.data();
  return {
    id: patientDoc.id,
    userId: data.userId,
    name: data.name,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

export async function getSponsorProfile(userId: string): Promise<Sponsor | null> {
  const sponsorDoc = await getDoc(doc(db, COLLECTIONS.SPONSORS, userId));
  if (!sponsorDoc.exists()) return null;
  
  const data = sponsorDoc.data();
  return {
    id: sponsorDoc.id,
    userId: data.userId,
    organizationName: data.organizationName,
    industry: data.industry,
    tier: data.tier,
    contribution: data.contribution,
    status: data.status,
    contactEmail: data.contactEmail,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

// ============================================
// Register Donor
// ============================================
export async function registerDonor(data: DonorRegistrationData): Promise<User> {
  // Create Firebase Auth user
  const credential = await createUserWithEmailAndPassword(auth, data.email, data.password);
  const userId = credential.user.uid;

  // Update display name
  await updateProfile(credential.user, { displayName: data.name });

  // Create base user document with onboarding flags
  const userDoc = {
    email: data.email,
    phone: data.phone,
    name: data.name,
    role: 'donor' as UserRole,
    isOnboardingComplete: false,
    isActive: true,
    lastLoginAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.USERS, userId), userDoc);

  // Create donor profile with default values
  const defaultHealthCriteria: HealthCriteria = {
    weight: true,
    health: true,
    travel: true,
    tattoo: true,
  };

  const donorDoc = {
    userId,
    bloodType: data.bloodType,
    location: data.location,
    isAvailable: true,
    isVerified: false,
    status: 'Pending',
    reliabilityScore: 0,
    donorTier: 'Bronze',
    totalDonations: 0,
    livesSaved: 0,
    lastDonationDate: null,
    nextEligibleDate: null,
    points: 0,
    healthCriteria: defaultHealthCriteria,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.DONORS, userId), donorDoc);

  return {
    id: userId,
    email: data.email,
    phone: data.phone,
    name: data.name,
    role: 'donor',
    isOnboardingComplete: false,
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============================================
// Register Patient/Requester
// ============================================
export async function registerPatient(data: PatientRegistrationData): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, data.email, data.password);
  const userId = credential.user.uid;

  await updateProfile(credential.user, { displayName: data.name });

  const userDoc = {
    email: data.email,
    phone: data.phone,
    name: data.name,
    role: 'patient' as UserRole,
    isOnboardingComplete: false,
    isActive: true,
    lastLoginAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.USERS, userId), userDoc);

  const patientDoc = {
    userId,
    name: data.name,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.PATIENTS, userId), patientDoc);

  return {
    id: userId,
    email: data.email,
    phone: data.phone,
    name: data.name,
    role: 'patient',
    isOnboardingComplete: false,
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============================================
// Register Sponsor
// ============================================
export async function registerSponsor(data: SponsorRegistrationData): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, data.email, data.password);
  const userId = credential.user.uid;

  await updateProfile(credential.user, { displayName: data.organizationName });

  const userDoc = {
    email: data.email,
    phone: '',
    name: data.organizationName,
    role: 'sponsor' as UserRole,
    isOnboardingComplete: false,
    isActive: true,
    lastLoginAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.USERS, userId), userDoc);

  const sponsorDoc = {
    userId,
    organizationName: data.organizationName,
    industry: data.industry,
    tier: 'Silver',
    contribution: 0,
    status: 'Active',
    contactEmail: data.contactEmail,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.SPONSORS, userId), sponsorDoc);

  return {
    id: userId,
    email: data.email,
    phone: '',
    name: data.organizationName,
    role: 'sponsor',
    isOnboardingComplete: false,
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============================================
// Register Admin
// ============================================
export async function registerAdmin(data: AdminRegistrationData): Promise<User> {
  const credential = await createUserWithEmailAndPassword(auth, data.email, data.password);
  const userId = credential.user.uid;

  await updateProfile(credential.user, { displayName: data.name });

  const userDoc = {
    email: data.email,
    phone: data.phone,
    name: data.name,
    role: 'admin' as UserRole,
    isOnboardingComplete: true, // Admins don't need onboarding
    isActive: true,
    lastLoginAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, COLLECTIONS.USERS, userId), userDoc);

  return {
    id: userId,
    email: data.email,
    phone: data.phone,
    name: data.name,
    role: 'admin',
    isOnboardingComplete: true,
    isActive: true,
    lastLoginAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============================================
// Admin: Get All Users with Pagination
// ============================================
export interface UserSearchFilters {
  role?: UserRole;
  isActive?: boolean;
  searchQuery?: string;
  limit?: number;
  startAfterDoc?: DocumentSnapshot;
}

export interface PaginatedUsersResult {
  users: User[];
  lastDoc: DocumentSnapshot | null;
  hasMore: boolean;
}

export async function getAllUsers(filters: UserSearchFilters = {}): Promise<PaginatedUsersResult> {
  const pageLimit = filters.limit || 25;
  const constraints: any[] = [];

  // Add role filter
  if (filters.role) {
    constraints.push(where('role', '==', filters.role));
  }

  // Add active status filter
  if (filters.isActive !== undefined) {
    constraints.push(where('isActive', '==', filters.isActive));
  }

  // Order by creation date
  constraints.push(orderBy('createdAt', 'desc'));

  // Pagination
  if (filters.startAfterDoc) {
    constraints.push(startAfter(filters.startAfterDoc));
  }

  constraints.push(limit(pageLimit + 1)); // Fetch one extra to check if there's more

  const q = query(collection(db, COLLECTIONS.USERS), ...constraints);
  const snapshot = await getDocs(q);

  const hasMore = snapshot.docs.length > pageLimit;
  const docs = hasMore ? snapshot.docs.slice(0, pageLimit) : snapshot.docs;

  let users: User[] = docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      email: data.email,
      phone: data.phone || '',
      name: data.name,
      role: data.role,
      isOnboardingComplete: data.isOnboardingComplete ?? false,
      isActive: data.isActive ?? true,
      lastLoginAt: data.lastLoginAt?.toDate() || null,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });

  // Client-side search filter (Firestore doesn't support full-text search)
  if (filters.searchQuery) {
    const searchLower = filters.searchQuery.toLowerCase();
    users = users.filter(user => 
      user.name.toLowerCase().includes(searchLower) ||
      user.email.toLowerCase().includes(searchLower)
    );
  }

  return {
    users,
    lastDoc: docs.length > 0 ? docs[docs.length - 1] : null,
    hasMore,
  };
}

// ============================================
// Admin: Get User Count by Role
// ============================================
export async function getUserCountByRole(): Promise<Record<UserRole, number>> {
  const snapshot = await getDocs(collection(db, COLLECTIONS.USERS));
  
  const counts: Record<UserRole, number> = {
    donor: 0,
    patient: 0,
    sponsor: 0,
    admin: 0,
  };

  snapshot.docs.forEach(doc => {
    const role = doc.data().role as UserRole;
    if (role && counts.hasOwnProperty(role)) {
      counts[role]++;
    }
  });

  return counts;
}

// ============================================
// Admin: Toggle User Active Status
// ============================================
export async function toggleUserActiveStatus(userId: string, isActive: boolean): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
    isActive,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Admin: Get User with Role Profile
// ============================================
export async function getUserWithProfile(userId: string): Promise<{
  user: User | null;
  roleProfile: Donor | Patient | Sponsor | null;
}> {
  const user = await getUserProfile(userId);
  if (!user) return { user: null, roleProfile: null };

  let roleProfile: Donor | Patient | Sponsor | null = null;

  switch (user.role) {
    case 'donor':
      roleProfile = await getDonorProfile(userId);
      break;
    case 'patient':
      roleProfile = await getPatientProfile(userId);
      break;
    case 'sponsor':
      roleProfile = await getSponsorProfile(userId);
      break;
  }

  return { user, roleProfile };
}

// ============================================
// Admin: Search Users by Email or Name
// ============================================
export async function searchUsers(searchQuery: string, roleFilter?: UserRole): Promise<User[]> {
  // Firestore doesn't support LIKE queries, so we fetch and filter client-side
  const constraints: any[] = [];
  
  if (roleFilter) {
    constraints.push(where('role', '==', roleFilter));
  }
  
  constraints.push(orderBy('createdAt', 'desc'));
  constraints.push(limit(100));

  const q = query(collection(db, COLLECTIONS.USERS), ...constraints);
  const snapshot = await getDocs(q);

  const searchLower = searchQuery.toLowerCase();
  
  return snapshot.docs
    .map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        email: data.email,
        phone: data.phone || '',
        name: data.name,
        role: data.role,
        isOnboardingComplete: data.isOnboardingComplete ?? false,
        isActive: data.isActive ?? true,
        lastLoginAt: data.lastLoginAt?.toDate() || null,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      };
    })
    .filter(user => 
      user.name.toLowerCase().includes(searchLower) ||
      user.email.toLowerCase().includes(searchLower)
    );
}

// ============================================
// UNIFIED REUSABLE AUTH API
// These functions provide a clean, consistent
// interface for all auth operations
// ============================================

// ============================================
// registerUser - Unified registration for all roles
// ============================================
export async function registerUser(data: RegisterUserData): Promise<AuthResult> {
  try {
    let user: User;

    switch (data.role) {
      case 'donor':
        if (!data.bloodType || !data.location) {
          return { success: false, error: 'Blood type and location are required for donors' };
        }
        user = await registerDonor({
          email: data.email,
          password: data.password,
          name: data.name,
          phone: data.phone || '',
          bloodType: data.bloodType,
          location: data.location,
        });
        break;

      case 'patient':
        user = await registerPatient({
          email: data.email,
          password: data.password,
          name: data.name,
          phone: data.phone || '',
        });
        break;

      case 'sponsor':
        if (!data.organizationName || !data.industry || !data.contactEmail) {
          return { success: false, error: 'Organization details are required for sponsors' };
        }
        user = await registerSponsor({
          email: data.email,
          password: data.password,
          organizationName: data.organizationName,
          industry: data.industry,
          contactEmail: data.contactEmail,
        });
        break;

      case 'admin':
        user = await registerAdmin({
          email: data.email,
          password: data.password,
          name: data.name,
          phone: data.phone || '',
        });
        break;

      default:
        return { success: false, error: 'Invalid role specified' };
    }

    return {
      success: true,
      user,
      needsOnboarding: data.role !== 'admin',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Registration failed',
    };
  }
}

// ============================================
// loginUser - Unified login with persistence
// ============================================
export async function loginUser(
  email: string,
  password: string,
  rememberMe: boolean = true
): Promise<AuthResult> {
  try {
    const credential = await signIn(email, password, rememberMe);
    const userProfile = await getUserProfile(credential.user.uid);

    if (!userProfile) {
      return {
        success: false,
        error: 'User profile not found. Please contact support.',
      };
    }

    return {
      success: true,
      user: userProfile,
      needsOnboarding: !userProfile.isOnboardingComplete && userProfile.role !== 'admin',
    };
  } catch (error: any) {
    let errorMessage = 'Login failed';
    
    // Provide user-friendly error messages
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'No account found with this email';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Incorrect password';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address';
        break;
      case 'auth/too-many-requests':
        errorMessage = 'Too many failed attempts. Please try again later';
        break;
      case 'auth/user-disabled':
        errorMessage = 'This account has been disabled';
        break;
      default:
        errorMessage = error.message || 'Login failed';
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}

// ============================================
// logoutUser - Clean logout with state cleanup
// ============================================
export async function logoutUser(): Promise<AuthResult> {
  try {
    await logOut();
    return { success: true };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Logout failed',
    };
  }
}

// ============================================
// getCurrentUserRole - Get role of current user
// ============================================
export async function getCurrentUserRole(): Promise<{
  role: UserRole | null;
  userId: string | null;
  isOnboardingComplete: boolean;
}> {
  const firebaseUser = auth.currentUser;
  
  if (!firebaseUser) {
    return { role: null, userId: null, isOnboardingComplete: false };
  }

  try {
    const userProfile = await getUserProfile(firebaseUser.uid);
    
    if (!userProfile) {
      return { role: null, userId: firebaseUser.uid, isOnboardingComplete: false };
    }

    return {
      role: userProfile.role,
      userId: userProfile.id,
      isOnboardingComplete: userProfile.isOnboardingComplete,
    };
  } catch (error) {
    console.error('Error getting current user role:', error);
    return { role: null, userId: firebaseUser.uid, isOnboardingComplete: false };
  }
}

// ============================================
// protectRoute - Check if user can access route
// Returns routing decision based on auth state
// ============================================
export type RouteDecision = 
  | { allowed: true; redirect: null }
  | { allowed: false; redirect: 'login' | 'onboarding' | 'unauthorized' | 'dashboard' };

export interface ProtectRouteOptions {
  allowedRoles?: UserRole[];
  requireOnboarding?: boolean;
}

export async function protectRoute(options: ProtectRouteOptions = {}): Promise<RouteDecision> {
  const firebaseUser = auth.currentUser;

  // Not logged in - redirect to login
  if (!firebaseUser) {
    return { allowed: false, redirect: 'login' };
  }

  try {
    const userProfile = await getUserProfile(firebaseUser.uid);

    // No profile found - redirect to login
    if (!userProfile) {
      return { allowed: false, redirect: 'login' };
    }

    // User is inactive - redirect to login
    if (!userProfile.isActive) {
      await logOut();
      return { allowed: false, redirect: 'login' };
    }

    // Check if onboarding is required (non-admin users)
    if (!options.requireOnboarding && !userProfile.isOnboardingComplete && userProfile.role !== 'admin') {
      return { allowed: false, redirect: 'onboarding' };
    }

    // Check role-based access
    if (options.allowedRoles && options.allowedRoles.length > 0) {
      if (!options.allowedRoles.includes(userProfile.role)) {
        return { allowed: false, redirect: 'unauthorized' };
      }
    }

    // All checks passed
    return { allowed: true, redirect: null };
  } catch (error) {
    console.error('Error in protectRoute:', error);
    return { allowed: false, redirect: 'login' };
  }
}

// ============================================
// getTargetDashboard - Get dashboard route for user
// ============================================
export type DashboardRoute = 'donor-dashboard' | 'patient-dashboard' | 'sponsor-dashboard' | 'admin-dashboard' | 'onboarding' | 'landing';

export async function getTargetDashboard(): Promise<DashboardRoute> {
  const firebaseUser = auth.currentUser;

  if (!firebaseUser) {
    return 'landing';
  }

  try {
    const userProfile = await getUserProfile(firebaseUser.uid);

    if (!userProfile) {
      return 'landing';
    }

    // Check onboarding first
    if (!userProfile.isOnboardingComplete && userProfile.role !== 'admin') {
      return 'onboarding';
    }

    // Return role-specific dashboard
    switch (userProfile.role) {
      case 'donor':
        return 'donor-dashboard';
      case 'patient':
        return 'patient-dashboard';
      case 'sponsor':
        return 'sponsor-dashboard';
      case 'admin':
        return 'admin-dashboard';
      default:
        return 'landing';
    }
  } catch (error) {
    console.error('Error getting target dashboard:', error);
    return 'landing';
  }
}

// ============================================
// isAuthenticated - Quick auth check
// ============================================
export function isAuthenticated(): boolean {
  return auth.currentUser !== null;
}

// ============================================
// waitForAuthReady - Wait for auth to initialize
// Useful for SSR or initial page load
// ============================================
export function waitForAuthReady(): Promise<FirebaseUser | null> {
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });
}
