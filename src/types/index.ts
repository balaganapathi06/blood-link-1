// ============================================
// BloodLink - Type Definitions
// ============================================

// Blood Types
export type BloodType = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';

// User Roles
export type UserRole = 'donor' | 'patient' | 'admin' | 'sponsor';

// Urgency Levels
export type UrgencyLevel = 'Standard' | 'High' | 'Critical';

// Donor Status
export type DonorStatus = 'Active' | 'Pending' | 'Inactive';

// Request Status
export type RequestStatus = 'Searching' | 'Accepted' | 'Fulfilled' | 'Cancelled';

// Donor Tier
export type DonorTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

// Sponsor Tier
export type SponsorTier = 'Platinum' | 'Gold' | 'Silver';

// Sponsor Status
export type SponsorStatus = 'Active' | 'Paused';

// Transaction Type
export type TransactionType = 'earn' | 'spend';

// Reward Type
export type RewardType = 
  | 'Gift Card / Voucher' 
  | 'Coffee / Food' 
  | 'Physical Product' 
  | 'Service Discount' 
  | 'Transport Credit' 
  | 'Charity Donation';

// Target Audience
export type TargetAudience = 
  | 'All Donors' 
  | 'First Time Donors' 
  | 'Specific Blood Drive' 
  | 'O- Negative Donors';

// Reward Category
export type RewardCategory = 'Food & Drink' | 'Shopping' | 'Wellness' | 'Entertainment';

// Industry Category
export type IndustryCategory = 
  | 'Food & Beverage' 
  | 'Retail & Shopping' 
  | 'Health & Wellness' 
  | 'Transportation' 
  | 'Entertainment' 
  | 'Other';

// ============================================
// Geo Location Data
// ============================================
export interface GeoLocation {
  lat: number;
  lng: number;
  city: string;
  state: string;
  pincode: string;
  address?: string;
  updatedAt: Date;
}

// Location Permission Status
export type LocationPermissionStatus = 'granted' | 'denied' | 'prompt' | 'unavailable';

// ============================================
// Base User Interface
// ============================================
export interface User {
  id: string;
  email: string;
  phone: string;
  name: string;
  role: UserRole;
  isOnboardingComplete: boolean;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Extended User with Role Profile (for Admin)
// ============================================
export interface UserWithProfile extends User {
  roleProfile?: Donor | Patient | Sponsor | null;
}

// ============================================
// Health Criteria for Donors
// ============================================
export interface HealthCriteria {
  weight: boolean;      // > 50kg
  health: boolean;      // Feeling well
  travel: boolean;      // No malaria zone travel
  tattoo: boolean;      // No recent tattoos (3 months)
}

// ============================================
// Donor Profile
// ============================================
export interface Donor {
  id: string;
  userId: string;
  bloodType: BloodType;
  location: string;  // Legacy text-based location
  geoLocation?: GeoLocation;  // Precise geo-location data
  isAvailable: boolean;
  isVerified: boolean;
  status: DonorStatus;
  reliabilityScore: number;
  donorTier: DonorTier;
  totalDonations: number;
  livesSaved: number;
  lastDonationDate: Date | null;
  nextEligibleDate: Date | null;
  points: number;
  healthCriteria: HealthCriteria;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Patient/Requester Profile
// ============================================
export interface Patient {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Blood Request
// ============================================
export interface BloodRequest {
  id: string;
  requesterId: string;
  patientName: string;
  bloodType: BloodType;
  urgency: UrgencyLevel;
  hospital: string;
  location: string;  // Legacy text-based location
  geoLocation?: GeoLocation;  // Precise geo-location data
  address: string;
  notes: string;
  status: RequestStatus;
  unitsNeeded: number;
  unitsFulfilled: number;
  donorsNotified: number;
  acceptedDonorId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Donation Record
// ============================================
export interface Donation {
  id: string;
  donorId: string;
  requestId: string | null;
  type: 'Whole Blood' | 'Platelet' | 'Plasma';
  location: string;
  date: Date;
  pointsEarned: number;
  verified: boolean;
  verifiedBy: string | null;
  verifiedAt: Date | null;
}

// ============================================
// Sponsor Profile
// ============================================
export interface Sponsor {
  id: string;
  userId: string;
  organizationName: string;
  industry: IndustryCategory;
  tier: SponsorTier;
  contribution: number;
  status: SponsorStatus;
  contactEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Campaign (Sponsor Rewards)
// ============================================
export interface Campaign {
  id: string;
  sponsorId: string;
  sponsorName: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  bg: string;
  rewardType: RewardType;
  targetAudience: TargetAudience;
  totalRewards: number;
  claimedCount: number;
  valuePerReward: string;
  termsAndInstructions: string;
  active: boolean;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Reward (Marketplace Items)
// ============================================
export interface Reward {
  id: string;
  title: string;
  image: string;
  category: RewardCategory;
  pointsCost: number;
  icon: string;
  active: boolean;
  createdAt: Date;
}

// ============================================
// Point Transaction
// ============================================
export interface PointTransaction {
  id: string;
  donorId: string;
  type: TransactionType;
  title: string;
  location: string;
  points: number;
  date: Date;
}

// ============================================
// Hospital/Blood Center
// ============================================
export interface Hospital {
  id: string;
  name: string;
  location: string;
  address: string;
  department?: string;
  createdAt: Date;
}

// ============================================
// Admin Audit Log
// ============================================
export type AdminActionType = 
  | 'verify_donor'
  | 'reject_donor'
  | 'remove_donor'
  | 'approve_request'
  | 'reject_request'
  | 'cancel_request'
  | 'update_sponsor_status'
  | 'verify_donation'
  | 'toggle_user_status';

export type AdminTargetType = 'donor' | 'patient' | 'sponsor' | 'request' | 'donation' | 'user';

export interface AdminLog {
  id: string;
  adminId: string;
  adminEmail?: string;
  action: AdminActionType;
  targetType: AdminTargetType;
  targetId: string;
  details?: string;
  timestamp: Date;
}

// ============================================
// Blood Compatibility Map
// ============================================
export const BLOOD_COMPATIBILITY: Record<BloodType, BloodType[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], // Universal Donor
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+']
};

// Helper function to check blood compatibility
export function canDonate(donorType: BloodType, recipientType: BloodType): boolean {
  return BLOOD_COMPATIBILITY[donorType]?.includes(recipientType) || false;
}

// ============================================
// Auth State
// ============================================
export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

// ============================================
// Registration Data
// ============================================
export interface DonorRegistrationData {
  email: string;
  password: string;
  name: string;
  phone: string;
  bloodType: BloodType;
  location: string;
}

export interface PatientRegistrationData {
  email: string;
  password: string;
  name: string;
  phone: string;
}

export interface SponsorRegistrationData {
  email: string;
  password: string;
  organizationName: string;
  industry: IndustryCategory;
  contactEmail: string;
}

export interface AdminRegistrationData {
  email: string;
  password: string;
  name: string;
  phone: string;
}
