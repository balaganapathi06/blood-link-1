// ============================================
// BloodLink - Firebase Initialization Script
// Run this once to seed sample data
// NOTE: Admin accounts must be created through the app UI
// ============================================

import { db } from '../src/firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS } from '../src/firebase/collections';

async function initializeFirebase() {
  console.log('🩸 BloodLink - Firebase Initialization\n');
  console.log('=====================================\n');

  // Note about admin creation
  console.log('1. Admin Account Setup');
  console.log('   ℹ️  Admin accounts should be created through the app');
  console.log('   ℹ️  For security, there are no hardcoded credentials\n');

  // 2. Add sample hospitals
  console.log('2. Adding sample hospitals...');
  const hospitals = [
    { name: 'City General Hospital', location: 'Downtown', address: '123 Main St', department: 'Blood Bank' },
    { name: 'Metro Medical Center', location: 'Midtown', address: '456 Health Ave', department: 'Transfusion Unit' },
    { name: 'Community Blood Center', location: 'Westside', address: '789 Care Blvd', department: 'Donation Center' },
  ];

  try {
    for (const hospital of hospitals) {
      await addDoc(collection(db, COLLECTIONS.HOSPITALS), {
        ...hospital,
        createdAt: serverTimestamp(),
      });
    }
    console.log(`   ✅ Added ${hospitals.length} sample hospitals\n`);
  } catch (error: any) {
    console.log(`   ⚠️  ${error.message}\n`);
  }

  // 3. Add sample rewards
  console.log('3. Adding sample rewards...');
  const rewards = [
    { title: 'Coffee Voucher', image: '☕', category: 'Food & Drink', pointsCost: 100, icon: 'local_cafe', active: true },
    { title: 'Movie Ticket', image: '🎬', category: 'Entertainment', pointsCost: 300, icon: 'movie', active: true },
    { title: 'Wellness Kit', image: '💆', category: 'Wellness', pointsCost: 500, icon: 'spa', active: true },
    { title: 'Shopping Voucher', image: '🛍️', category: 'Shopping', pointsCost: 400, icon: 'shopping_bag', active: true },
  ];

  try {
    for (const reward of rewards) {
      await addDoc(collection(db, COLLECTIONS.REWARDS), {
        ...reward,
        createdAt: serverTimestamp(),
      });
    }
    console.log(`   ✅ Added ${rewards.length} sample rewards\n`);
  } catch (error: any) {
    console.log(`   ⚠️  ${error.message}\n`);
  }

  console.log('=====================================');
  console.log('✅ Firebase initialization complete!\n');
  console.log('You can now:');
  console.log('  • Register an admin account through the app');
  console.log('  • Register new donors, patients, sponsors');
  console.log('  • Create blood requests and campaigns\n');
}

// Run initialization
initializeFirebase().then(() => {
  console.log('Exiting...');
  process.exit(0);
}).catch((error) => {
  console.error('Initialization failed:', error);
  process.exit(1);
});
