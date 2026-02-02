// ============================================
// BloodLink - Donor Service
// Handles all donor-related operations
// ============================================

import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  collection,
  addDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';
import {
  Donor,
  BloodType,
  HealthCriteria,
  BloodRequest,
  PointTransaction,
  Donation,
  canDonate,
  BLOOD_COMPATIBILITY,
} from '../types';

// ============================================
// Get Donor by ID
// ============================================
export async function getDonorById(donorId: string): Promise<Donor | null> {
  const donorDoc = await getDoc(doc(db, COLLECTIONS.DONORS, donorId));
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

// ============================================
// Get All Donors (for Admin - unfiltered)
// ============================================
export async function getAllDonors(): Promise<Donor[]> {
  const snapshot = await getDocs(collection(db, COLLECTIONS.DONORS));
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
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
  });
}

// ============================================
// Get Available Donors by Blood Type
// ============================================
export async function getAvailableDonorsByBloodType(bloodType: BloodType): Promise<Donor[]> {
  // Find compatible donor blood types
  const compatibleTypes: BloodType[] = [];
  for (const [donorType, recipients] of Object.entries(BLOOD_COMPATIBILITY)) {
    if (recipients.includes(bloodType)) {
      compatibleTypes.push(donorType as BloodType);
    }
  }

  const donors: Donor[] = [];

  for (const type of compatibleTypes) {
    const q = query(
      collection(db, COLLECTIONS.DONORS),
      where('bloodType', '==', type),
      where('isAvailable', '==', true),
      where('isVerified', '==', true),
      where('status', '==', 'Active')
    );

    const snapshot = await getDocs(q);
    snapshot.docs.forEach(doc => {
      const data = doc.data();
      donors.push({
        id: doc.id,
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
      });
    });
  }

  return donors;
}

// ============================================
// Update Donor Availability
// ============================================
export async function updateDonorAvailability(donorId: string, isAvailable: boolean): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
    isAvailable,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Update Donor Profile
// ============================================
export async function updateDonorProfile(
  donorId: string,
  updates: Partial<Pick<Donor, 'bloodType' | 'location' | 'healthCriteria'>>
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Update Health Criteria
// ============================================
export async function updateHealthCriteria(donorId: string, criteria: HealthCriteria): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
    healthCriteria: criteria,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Respond to Blood Request
// ============================================
export async function respondToRequest(
  donorId: string,
  requestId: string
): Promise<{ success: boolean; message: string }> {
  // Get donor
  const donor = await getDonorById(donorId);
  if (!donor) {
    return { success: false, message: 'Donor not found' };
  }

  // Check if donor is eligible with detailed error messages
  if (!donor.isAvailable) {
    return { success: false, message: 'You are not eligible to respond: Your availability is set to OFF. Please turn on availability in your dashboard.' };
  }
  if (!donor.isVerified) {
    return { success: false, message: 'You are not eligible to respond: Your account is not verified. Please contact admin for verification.' };
  }
  if (donor.status !== 'Active') {
    return { success: false, message: `You are not eligible to respond: Your account status is "${donor.status}". Please contact admin to activate your account.` };
  }

  // Check health criteria
  const allCriteriaMet = Object.values(donor.healthCriteria).every(Boolean);
  if (!allCriteriaMet) {
    return { success: false, message: 'Please complete your health criteria checklist' };
  }

  // Check next eligible date
  if (donor.nextEligibleDate && donor.nextEligibleDate > new Date()) {
    return { success: false, message: 'You are not yet eligible to donate again' };
  }

  // Get request
  const requestDoc = await getDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId));
  if (!requestDoc.exists()) {
    return { success: false, message: 'Request not found' };
  }

  const request = requestDoc.data();

  // Check blood compatibility
  if (!canDonate(donor.bloodType, request.bloodType)) {
    return { success: false, message: 'Your blood type is not compatible with this request' };
  }

  // Check if request is still active
  if (request.status !== 'Searching') {
    return { success: false, message: 'This request is no longer accepting responses' };
  }

  // Update request with accepted donor
  await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
    status: 'Accepted',
    acceptedDonorId: donorId,
    updatedAt: serverTimestamp(),
  });

  return { success: true, message: 'You have successfully responded to the request' };
}

// ============================================
// Get Donor Point Transactions
// ============================================
export async function getDonorTransactions(donorId: string): Promise<PointTransaction[]> {
  const q = query(
    collection(db, COLLECTIONS.POINT_TRANSACTIONS),
    where('donorId', '==', donorId),
    orderBy('date', 'desc'),
    limit(50)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      donorId: data.donorId,
      type: data.type,
      title: data.title,
      location: data.location,
      points: data.points,
      date: data.date?.toDate() || new Date(),
    };
  });
}

// ============================================
// Get Donor Donation History
// ============================================
export async function getDonorDonations(donorId: string): Promise<Donation[]> {
  const q = query(
    collection(db, COLLECTIONS.DONATIONS),
    where('donorId', '==', donorId),
    orderBy('date', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      donorId: data.donorId,
      requestId: data.requestId,
      type: data.type,
      location: data.location,
      date: data.date?.toDate() || new Date(),
      pointsEarned: data.pointsEarned,
      verified: data.verified,
      verifiedBy: data.verifiedBy,
      verifiedAt: data.verifiedAt?.toDate() || null,
    };
  });
}

// ============================================
// Add Points to Donor
// ============================================
export async function addPointsToDonor(
  donorId: string,
  points: number,
  title: string,
  location: string
): Promise<void> {
  // Update donor points
  const donor = await getDonorById(donorId);
  if (!donor) throw new Error('Donor not found');

  await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
    points: donor.points + points,
    updatedAt: serverTimestamp(),
  });

  // Create transaction record
  await addDoc(collection(db, COLLECTIONS.POINT_TRANSACTIONS), {
    donorId,
    type: 'earn',
    title,
    location,
    points,
    date: serverTimestamp(),
  });
}

// ============================================
// Spend Points
// ============================================
export async function spendPoints(
  donorId: string,
  points: number,
  title: string
): Promise<{ success: boolean; message: string }> {
  const donor = await getDonorById(donorId);
  if (!donor) {
    return { success: false, message: 'Donor not found' };
  }

  if (donor.points < points) {
    return { success: false, message: 'Insufficient points' };
  }

  await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
    points: donor.points - points,
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, COLLECTIONS.POINT_TRANSACTIONS), {
    donorId,
    type: 'spend',
    title,
    location: 'Rewards Store',
    points: -points,
    date: serverTimestamp(),
  });

  return { success: true, message: 'Points redeemed successfully' };
}

// ============================================
// Calculate Donor Tier
// ============================================
export function calculateDonorTier(totalDonations: number): 'Bronze' | 'Silver' | 'Gold' | 'Platinum' {
  if (totalDonations >= 25) return 'Platinum';
  if (totalDonations >= 15) return 'Gold';
  if (totalDonations >= 5) return 'Silver';
  return 'Bronze';
}

// ============================================
// Update Donor Stats After Donation
// ============================================
export async function recordDonation(
  donorId: string,
  requestId: string | null,
  type: 'Whole Blood' | 'Platelet' | 'Plasma',
  location: string
): Promise<void> {
  const donor = await getDonorById(donorId);
  if (!donor) throw new Error('Donor not found');

  // Points based on donation type
  const pointsMap = {
    'Whole Blood': 500,
    'Platelet': 700,
    'Plasma': 600,
  };
  const pointsEarned = pointsMap[type];

  // Calculate next eligible date (56 days for whole blood)
  const nextEligible = new Date();
  nextEligible.setDate(nextEligible.getDate() + 56);

  // Update donor stats
  const newTotalDonations = donor.totalDonations + 1;
  const newTier = calculateDonorTier(newTotalDonations);

  await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
    totalDonations: newTotalDonations,
    livesSaved: donor.livesSaved + 3, // Each donation can save up to 3 lives
    lastDonationDate: serverTimestamp(),
    nextEligibleDate: Timestamp.fromDate(nextEligible),
    donorTier: newTier,
    points: donor.points + pointsEarned,
    reliabilityScore: Math.min(100, donor.reliabilityScore + 2),
    updatedAt: serverTimestamp(),
  });

  // Create donation record
  await addDoc(collection(db, COLLECTIONS.DONATIONS), {
    donorId,
    requestId,
    type,
    location,
    date: serverTimestamp(),
    pointsEarned,
    verified: false,
    verifiedBy: null,
    verifiedAt: null,
  });

  // Create point transaction
  await addDoc(collection(db, COLLECTIONS.POINT_TRANSACTIONS), {
    donorId,
    type: 'earn',
    title: `${type} Donation`,
    location,
    points: pointsEarned,
    date: serverTimestamp(),
  });
}
