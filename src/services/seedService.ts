// ============================================
// BloodLink - Admin Seed Data Service
// Call these functions after logging in as admin
// ============================================

import { collection, addDoc, getDocs, serverTimestamp, query, limit } from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';

// ============================================
// Seed Sample Hospitals
// ============================================
export async function seedHospitals(): Promise<{ success: boolean; message: string }> {
  // Check if hospitals already exist
  const existing = await getDocs(query(collection(db, COLLECTIONS.HOSPITALS), limit(1)));
  if (!existing.empty) {
    return { success: true, message: 'Hospitals already seeded' };
  }

  const hospitals = [
    { name: 'City General Hospital', location: 'Downtown', address: '123 Main St', department: 'Blood Bank' },
    { name: 'Metro Medical Center', location: 'Midtown', address: '456 Health Ave', department: 'Transfusion Unit' },
    { name: 'Community Blood Center', location: 'Westside', address: '789 Care Blvd', department: 'Donation Center' },
    { name: 'Regional Hospital', location: 'Eastside', address: '321 Medical Dr', department: 'Emergency Blood Bank' },
    { name: 'University Medical Center', location: 'Campus', address: '555 University Ave', department: 'Blood Services' },
  ];

  try {
    for (const hospital of hospitals) {
      await addDoc(collection(db, COLLECTIONS.HOSPITALS), {
        ...hospital,
        createdAt: serverTimestamp(),
      });
    }
    return { success: true, message: `Added ${hospitals.length} hospitals` };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

// ============================================
// Seed Sample Rewards
// ============================================
export async function seedRewards(): Promise<{ success: boolean; message: string }> {
  // Check if rewards already exist
  const existing = await getDocs(query(collection(db, COLLECTIONS.REWARDS), limit(1)));
  if (!existing.empty) {
    return { success: true, message: 'Rewards already seeded' };
  }

  const rewards = [
    { title: 'Coffee Voucher', image: '☕', category: 'Food & Drink', pointsCost: 100, icon: 'local_cafe', active: true },
    { title: 'Free Sandwich', image: '🥪', category: 'Food & Drink', pointsCost: 150, icon: 'lunch_dining', active: true },
    { title: 'Movie Ticket', image: '🎬', category: 'Entertainment', pointsCost: 300, icon: 'movie', active: true },
    { title: 'Spotify Premium 1 Month', image: '🎵', category: 'Entertainment', pointsCost: 400, icon: 'headphones', active: true },
    { title: 'Wellness Kit', image: '💆', category: 'Wellness', pointsCost: 500, icon: 'spa', active: true },
    { title: 'Gym Day Pass', image: '🏋️', category: 'Wellness', pointsCost: 250, icon: 'fitness_center', active: true },
    { title: 'Shopping Voucher $10', image: '🛍️', category: 'Shopping', pointsCost: 400, icon: 'shopping_bag', active: true },
    { title: 'Amazon Gift Card $5', image: '📦', category: 'Shopping', pointsCost: 200, icon: 'card_giftcard', active: true },
  ];

  try {
    for (const reward of rewards) {
      await addDoc(collection(db, COLLECTIONS.REWARDS), {
        ...reward,
        createdAt: serverTimestamp(),
      });
    }
    return { success: true, message: `Added ${rewards.length} rewards` };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

// ============================================
// Seed All Data (call after admin login)
// ============================================
export async function seedAllData(): Promise<{
  hospitals: { success: boolean; message: string };
  rewards: { success: boolean; message: string };
}> {
  const hospitals = await seedHospitals();
  const rewards = await seedRewards();
  
  return { hospitals, rewards };
}
