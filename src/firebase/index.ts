// ============================================
// BloodLink - Firebase Index
// Export all Firebase-related modules
// ============================================

// Firebase Configuration
export { app, auth, db, analytics } from './config';

// Collection References
export {
  COLLECTIONS,
  usersCollection,
  donorsCollection,
  patientsCollection,
  sponsorsCollection,
  bloodRequestsCollection,
  donationsCollection,
  campaignsCollection,
  rewardsCollection,
  pointTransactionsCollection,
  hospitalsCollection,
  getUserDoc,
  getDonorDoc,
  getPatientDoc,
  getSponsorDoc,
  getBloodRequestDoc,
  getDonationDoc,
  getCampaignDoc,
  getRewardDoc,
  getPointTransactionDoc,
  getHospitalDoc,
} from './collections';

// Security Rules Reference
export { firestoreRules } from './security-rules';
