// ============================================
// BloodLink - Firestore Collection References
// Centralized collection names for consistency
// ============================================

import { 
  collection, 
  doc, 
  CollectionReference,
  DocumentReference 
} from 'firebase/firestore';
import { db } from './config';

// Collection Names
export const COLLECTIONS = {
  USERS: 'users',
  DONORS: 'donors',
  PATIENTS: 'patients',
  SPONSORS: 'sponsors',
  BLOOD_REQUESTS: 'bloodRequests',
  DONATIONS: 'donations',
  CAMPAIGNS: 'campaigns',
  REWARDS: 'rewards',
  POINT_TRANSACTIONS: 'pointTransactions',
  HOSPITALS: 'hospitals',
  ADMIN_LOGS: 'adminLogs',
} as const;

// Collection References
export const usersCollection = collection(db, COLLECTIONS.USERS);
export const donorsCollection = collection(db, COLLECTIONS.DONORS);
export const patientsCollection = collection(db, COLLECTIONS.PATIENTS);
export const sponsorsCollection = collection(db, COLLECTIONS.SPONSORS);
export const bloodRequestsCollection = collection(db, COLLECTIONS.BLOOD_REQUESTS);
export const donationsCollection = collection(db, COLLECTIONS.DONATIONS);
export const campaignsCollection = collection(db, COLLECTIONS.CAMPAIGNS);
export const rewardsCollection = collection(db, COLLECTIONS.REWARDS);
export const pointTransactionsCollection = collection(db, COLLECTIONS.POINT_TRANSACTIONS);
export const hospitalsCollection = collection(db, COLLECTIONS.HOSPITALS);

// Helper to get document reference
export const getUserDoc = (userId: string): DocumentReference => 
  doc(db, COLLECTIONS.USERS, userId);

export const getDonorDoc = (donorId: string): DocumentReference => 
  doc(db, COLLECTIONS.DONORS, donorId);

export const getPatientDoc = (patientId: string): DocumentReference => 
  doc(db, COLLECTIONS.PATIENTS, patientId);

export const getSponsorDoc = (sponsorId: string): DocumentReference => 
  doc(db, COLLECTIONS.SPONSORS, sponsorId);

export const getBloodRequestDoc = (requestId: string): DocumentReference => 
  doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId);

export const getDonationDoc = (donationId: string): DocumentReference => 
  doc(db, COLLECTIONS.DONATIONS, donationId);

export const getCampaignDoc = (campaignId: string): DocumentReference => 
  doc(db, COLLECTIONS.CAMPAIGNS, campaignId);

export const getRewardDoc = (rewardId: string): DocumentReference => 
  doc(db, COLLECTIONS.REWARDS, rewardId);

export const getPointTransactionDoc = (transactionId: string): DocumentReference => 
  doc(db, COLLECTIONS.POINT_TRANSACTIONS, transactionId);

export const getHospitalDoc = (hospitalId: string): DocumentReference => 
  doc(db, COLLECTIONS.HOSPITALS, hospitalId);

export const getAdminLogDoc = (logId: string): DocumentReference => 
  doc(db, COLLECTIONS.ADMIN_LOGS, logId);

export const adminLogsCollection = collection(db, COLLECTIONS.ADMIN_LOGS);
