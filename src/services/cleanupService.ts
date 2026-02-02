// ============================================
// BloodLink - Cleanup Mock Data Service
// Removes seeded/mock data while preserving real user data
// ============================================

import { 
  collection, 
  getDocs, 
  deleteDoc, 
  doc,
  query,
  where,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';

// ============================================
// Delete All Documents in a Collection
// ============================================
async function deleteCollection(collectionName: string): Promise<number> {
  const snapshot = await getDocs(collection(db, collectionName));
  
  if (snapshot.empty) {
    console.log(`[Cleanup] ${collectionName}: No documents to delete`);
    return 0;
  }

  // Use batched writes for efficiency (max 500 per batch)
  const batchSize = 500;
  let deleted = 0;
  
  const docs = snapshot.docs;
  for (let i = 0; i < docs.length; i += batchSize) {
    const batch = writeBatch(db);
    const chunk = docs.slice(i, i + batchSize);
    
    chunk.forEach(docSnap => {
      batch.delete(doc(db, collectionName, docSnap.id));
    });
    
    await batch.commit();
    deleted += chunk.length;
  }
  
  console.log(`[Cleanup] ${collectionName}: Deleted ${deleted} documents`);
  return deleted;
}

// ============================================
// Remove Seeded Hospitals (mock data)
// ============================================
export async function cleanupSeedHospitals(): Promise<{ success: boolean; deleted: number; message: string }> {
  try {
    const deleted = await deleteCollection(COLLECTIONS.HOSPITALS);
    return { 
      success: true, 
      deleted, 
      message: `Removed ${deleted} seeded hospitals` 
    };
  } catch (error: any) {
    console.error('[Cleanup] Failed to remove hospitals:', error);
    return { success: false, deleted: 0, message: error.message };
  }
}

// ============================================
// Remove Seeded Rewards (mock data)
// ============================================
export async function cleanupSeedRewards(): Promise<{ success: boolean; deleted: number; message: string }> {
  try {
    const deleted = await deleteCollection(COLLECTIONS.REWARDS);
    return { 
      success: true, 
      deleted, 
      message: `Removed ${deleted} seeded rewards` 
    };
  } catch (error: any) {
    console.error('[Cleanup] Failed to remove rewards:', error);
    return { success: false, deleted: 0, message: error.message };
  }
}

// ============================================
// Remove All Mock/Seed Data
// This removes ONLY seeded data (hospitals, rewards)
// User data (users, donors, patients, sponsors) is PRESERVED
// ============================================
export async function cleanupAllMockData(): Promise<{
  hospitals: { success: boolean; deleted: number; message: string };
  rewards: { success: boolean; deleted: number; message: string };
  totalDeleted: number;
}> {
  console.log('[Cleanup] Starting mock data cleanup...');
  console.log('[Cleanup] User data (users, donors, patients, sponsors) will be PRESERVED');
  
  const hospitals = await cleanupSeedHospitals();
  const rewards = await cleanupSeedRewards();
  
  const totalDeleted = hospitals.deleted + rewards.deleted;
  
  console.log(`[Cleanup] Complete! Total deleted: ${totalDeleted} documents`);
  
  return {
    hospitals,
    rewards,
    totalDeleted,
  };
}

// ============================================
// DANGER: Remove orphaned data (use with caution)
// Removes donations/transactions that don't belong to existing users
// ============================================
export async function cleanupOrphanedData(): Promise<{
  donations: number;
  transactions: number;
}> {
  console.log('[Cleanup] Checking for orphaned data...');
  
  // Get all valid user IDs
  const usersSnapshot = await getDocs(collection(db, COLLECTIONS.USERS));
  const validUserIds = new Set(usersSnapshot.docs.map(d => d.id));
  
  console.log(`[Cleanup] Found ${validUserIds.size} valid users`);
  
  let orphanedDonations = 0;
  let orphanedTransactions = 0;
  
  // Check donations
  const donationsSnapshot = await getDocs(collection(db, COLLECTIONS.DONATIONS));
  for (const docSnap of donationsSnapshot.docs) {
    const data = docSnap.data();
    if (!validUserIds.has(data.donorId)) {
      await deleteDoc(doc(db, COLLECTIONS.DONATIONS, docSnap.id));
      orphanedDonations++;
    }
  }
  
  // Check point transactions
  const transactionsSnapshot = await getDocs(collection(db, COLLECTIONS.POINT_TRANSACTIONS));
  for (const docSnap of transactionsSnapshot.docs) {
    const data = docSnap.data();
    if (!validUserIds.has(data.donorId)) {
      await deleteDoc(doc(db, COLLECTIONS.POINT_TRANSACTIONS, docSnap.id));
      orphanedTransactions++;
    }
  }
  
  console.log(`[Cleanup] Removed ${orphanedDonations} orphaned donations`);
  console.log(`[Cleanup] Removed ${orphanedTransactions} orphaned transactions`);
  
  return {
    donations: orphanedDonations,
    transactions: orphanedTransactions,
  };
}

// ============================================
// Get Collection Stats (for verification)
// ============================================
export async function getCollectionStats(): Promise<Record<string, number>> {
  const stats: Record<string, number> = {};
  
  const collections = [
    COLLECTIONS.USERS,
    COLLECTIONS.DONORS,
    COLLECTIONS.PATIENTS,
    COLLECTIONS.SPONSORS,
    COLLECTIONS.BLOOD_REQUESTS,
    COLLECTIONS.DONATIONS,
    COLLECTIONS.CAMPAIGNS,
    COLLECTIONS.REWARDS,
    COLLECTIONS.POINT_TRANSACTIONS,
    COLLECTIONS.HOSPITALS,
  ];
  
  for (const coll of collections) {
    const snapshot = await getDocs(collection(db, coll));
    stats[coll] = snapshot.size;
  }
  
  return stats;
}

// ============================================
// Print Collection Stats
// ============================================
export async function printCollectionStats(): Promise<void> {
  console.log('\n========== FIRESTORE COLLECTION STATS ==========');
  const stats = await getCollectionStats();
  
  console.log('\n📊 User Data (PRESERVED):');
  console.log(`   users:            ${stats[COLLECTIONS.USERS]}`);
  console.log(`   donors:           ${stats[COLLECTIONS.DONORS]}`);
  console.log(`   patients:         ${stats[COLLECTIONS.PATIENTS]}`);
  console.log(`   sponsors:         ${stats[COLLECTIONS.SPONSORS]}`);
  
  console.log('\n📋 Activity Data:');
  console.log(`   bloodRequests:    ${stats[COLLECTIONS.BLOOD_REQUESTS]}`);
  console.log(`   donations:        ${stats[COLLECTIONS.DONATIONS]}`);
  console.log(`   campaigns:        ${stats[COLLECTIONS.CAMPAIGNS]}`);
  console.log(`   pointTransactions: ${stats[COLLECTIONS.POINT_TRANSACTIONS]}`);
  
  console.log('\n🎁 Seed/Mock Data:');
  console.log(`   hospitals:        ${stats[COLLECTIONS.HOSPITALS]}`);
  console.log(`   rewards:          ${stats[COLLECTIONS.REWARDS]}`);
  
  console.log('\n================================================\n');
}
