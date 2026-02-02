// ============================================
// BloodLink - Admin Service
// Handles admin operations: verification, stats, audit logs
// ALL operations are Firestore-backed with audit logging
// ============================================

import {
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  collection,
  Timestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';
import {
  Donor,
  Sponsor,
  Donation,
  BloodRequest,
  BloodType,
  AdminLog,
  AdminActionType,
  AdminTargetType,
  User,
} from '../types';

// ============================================
// AUDIT LOGGING
// All admin actions are logged for accountability
// ============================================

export async function createAdminLog(
  adminId: string,
  adminEmail: string,
  action: AdminActionType,
  targetType: AdminTargetType,
  targetId: string,
  details?: string
): Promise<void> {
  await addDoc(collection(db, COLLECTIONS.ADMIN_LOGS), {
    adminId,
    adminEmail,
    action,
    targetType,
    targetId,
    details: details || '',
    timestamp: serverTimestamp(),
  });
}

export async function getAdminLogs(limitCount: number = 50): Promise<AdminLog[]> {
  const q = query(
    collection(db, COLLECTIONS.ADMIN_LOGS),
    orderBy('timestamp', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      adminId: data.adminId,
      adminEmail: data.adminEmail,
      action: data.action,
      targetType: data.targetType,
      targetId: data.targetId,
      details: data.details,
      timestamp: data.timestamp?.toDate() || new Date(),
    };
  });
}

// ============================================
// DONOR MANAGEMENT (with audit logging)
// ============================================

export async function verifyDonor(
  donorId: string,
  adminId: string,
  adminEmail: string
): Promise<void> {
  console.log('[AdminService] verifyDonor called:', { donorId, adminId, adminEmail });
  
  // First, update the donor document
  try {
    await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
      isVerified: true,
      status: 'Active',
      updatedAt: serverTimestamp(),
    });
    console.log('[AdminService] Donor document updated successfully');
  } catch (err: any) {
    console.error('[AdminService] Failed to update donor document:', err.code, err.message);
    throw new Error(`Failed to update donor: ${err.code || err.message}`);
  }

  // Then, log the action (don't fail the whole operation if logging fails)
  try {
    // Get donor info for logging
    const donorDoc = await getDoc(doc(db, COLLECTIONS.DONORS, donorId));
    const donorData = donorDoc.data();
    
    await createAdminLog(
      adminId,
      adminEmail,
      'verify_donor',
      'donor',
      donorId,
      `Verified donor with blood type ${donorData?.bloodType || 'unknown'}`
    );
    console.log('[AdminService] Admin log created successfully');
  } catch (logErr: any) {
    // Log error but don't fail the operation - the donor is already verified
    console.warn('[AdminService] Failed to create admin log (non-critical):', logErr.code, logErr.message);
  }
}

export async function rejectDonor(
  donorId: string,
  adminId: string,
  adminEmail: string,
  reason?: string
): Promise<void> {
  console.log('[AdminService] rejectDonor called:', { donorId, adminId });
  
  try {
    await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
      isVerified: false,
      status: 'Inactive',
      updatedAt: serverTimestamp(),
    });
    console.log('[AdminService] Donor rejected successfully');
  } catch (err: any) {
    console.error('[AdminService] Failed to reject donor:', err.code, err.message);
    throw new Error(`Failed to reject donor: ${err.code || err.message}`);
  }

  try {
    await createAdminLog(
      adminId,
      adminEmail,
      'reject_donor',
      'donor',
      donorId,
      reason || 'Donor verification rejected'
    );
  } catch (logErr: any) {
    console.warn('[AdminService] Failed to create admin log (non-critical):', logErr.code, logErr.message);
  }
}

export async function removeDonor(
  donorId: string,
  adminId: string,
  adminEmail: string,
  reason?: string
): Promise<void> {
  console.log('[AdminService] removeDonor called:', { donorId, adminId });
  
  try {
    // Soft delete - set status to Inactive and mark as unavailable
    await updateDoc(doc(db, COLLECTIONS.DONORS, donorId), {
      isVerified: false,
      isAvailable: false,
      status: 'Inactive',
      updatedAt: serverTimestamp(),
    });
    console.log('[AdminService] Donor removed successfully');
  } catch (err: any) {
    console.error('[AdminService] Failed to remove donor:', err.code, err.message);
    throw new Error(`Failed to remove donor: ${err.code || err.message}`);
  }

  try {
    await createAdminLog(
      adminId,
      adminEmail,
      'remove_donor',
      'donor',
      donorId,
      reason || 'Donor removed from platform'
    );
  } catch (logErr: any) {
    console.warn('[AdminService] Failed to create admin log (non-critical):', logErr.code, logErr.message);
  }
}

export async function getPendingDonors(): Promise<Donor[]> {
  const q = query(
    collection(db, COLLECTIONS.DONORS),
    where('status', '==', 'Pending'),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      userId: data.userId,
      bloodType: data.bloodType,
      location: data.location,
      geoLocation: data.geoLocation,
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

export async function getVerifiedDonors(): Promise<Donor[]> {
  const q = query(
    collection(db, COLLECTIONS.DONORS),
    where('isVerified', '==', true),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      userId: data.userId,
      bloodType: data.bloodType,
      location: data.location,
      geoLocation: data.geoLocation,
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
// REQUEST MANAGEMENT (with audit logging)
// ============================================

export async function approveRequest(
  requestId: string,
  adminId: string,
  adminEmail: string
): Promise<void> {
  console.log('[AdminService] approveRequest called:', { requestId, adminId });
  
  let requestData: any;
  try {
    const requestDoc = await getDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId));
    requestData = requestDoc.data();

    await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
      status: 'Searching',
      updatedAt: serverTimestamp(),
    });
    console.log('[AdminService] Request approved successfully');
  } catch (err: any) {
    console.error('[AdminService] Failed to approve request:', err.code, err.message);
    throw new Error(`Failed to approve request: ${err.code || err.message}`);
  }

  try {
    await createAdminLog(
      adminId,
      adminEmail,
      'approve_request',
      'request',
      requestId,
      `Approved ${requestData?.urgency || ''} request for ${requestData?.bloodType || 'unknown'} at ${requestData?.hospital || 'unknown'}`
    );
  } catch (logErr: any) {
    console.warn('[AdminService] Failed to create admin log (non-critical):', logErr.code, logErr.message);
  }
}

export async function rejectRequest(
  requestId: string,
  adminId: string,
  adminEmail: string,
  reason?: string
): Promise<void> {
  console.log('[AdminService] rejectRequest called:', { requestId, adminId });
  
  try {
    await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    console.log('[AdminService] Request rejected successfully');
  } catch (err: any) {
    console.error('[AdminService] Failed to reject request:', err.code, err.message);
    throw new Error(`Failed to reject request: ${err.code || err.message}`);
  }

  try {
    await createAdminLog(
      adminId,
      adminEmail,
      'reject_request',
      'request',
      requestId,
      reason || 'Request rejected by admin'
    );
  } catch (logErr: any) {
    console.warn('[AdminService] Failed to create admin log (non-critical):', logErr.code, logErr.message);
  }
}

export async function cancelRequestByAdmin(
  requestId: string,
  adminId: string,
  adminEmail: string,
  reason?: string
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
    status: 'Cancelled',
    updatedAt: serverTimestamp(),
  });

  await createAdminLog(
    adminId,
    adminEmail,
    'cancel_request',
    'request',
    requestId,
    reason || 'Request cancelled by admin'
  );
}

// ============================================
// DONATION VERIFICATION (with audit logging)
// ============================================

export async function verifyDonation(
  donationId: string, 
  adminId: string,
  adminEmail: string
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.DONATIONS, donationId), {
    verified: true,
    verifiedBy: adminId,
    verifiedAt: serverTimestamp(),
  });

  await createAdminLog(
    adminId,
    adminEmail,
    'verify_donation',
    'donation',
    donationId,
    'Donation verified'
  );
}

export async function getUnverifiedDonations(): Promise<Donation[]> {
  const q = query(
    collection(db, COLLECTIONS.DONATIONS),
    where('verified', '==', false),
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

export async function getAllDonations(): Promise<Donation[]> {
  const q = query(
    collection(db, COLLECTIONS.DONATIONS),
    orderBy('date', 'desc'),
    limit(100)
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
// SPONSOR MANAGEMENT (with audit logging)
// ============================================

export async function getAllSponsors(): Promise<Sponsor[]> {
  const snapshot = await getDocs(collection(db, COLLECTIONS.SPONSORS));
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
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
  });
}

export async function updateSponsorStatus(
  sponsorId: string, 
  status: 'Active' | 'Paused',
  adminId: string,
  adminEmail: string
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.SPONSORS, sponsorId), {
    status,
    updatedAt: serverTimestamp(),
  });

  await createAdminLog(
    adminId,
    adminEmail,
    'update_sponsor_status',
    'sponsor',
    sponsorId,
    `Updated sponsor status to ${status}`
  );
}

// ============================================
// DASHBOARD STATISTICS (Real-time from Firestore)
// ============================================

export interface DashboardStats {
  totalDonors: number;
  activeDonors: number;
  pendingDonors: number;
  onlineDonors: number;
  totalRequests: number;
  activeRequests: number;
  criticalRequests: number;
  highRequests: number;
  mediumRequests: number;
  lowRequests: number;
  totalDonations: number;
  totalSponsors: number;
  activeSponsors: number;
  bloodTypeStats: Record<BloodType, { donors: number; requests: number }>;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  // Get all donors
  const donorsSnapshot = await getDocs(collection(db, COLLECTIONS.DONORS));
  const donors = donorsSnapshot.docs.map(d => d.data());
  
  // Get all requests
  const requestsSnapshot = await getDocs(collection(db, COLLECTIONS.BLOOD_REQUESTS));
  const requests = requestsSnapshot.docs.map(r => r.data());
  
  // Get all donations
  const donationsSnapshot = await getDocs(collection(db, COLLECTIONS.DONATIONS));
  
  // Get all sponsors
  const sponsorsSnapshot = await getDocs(collection(db, COLLECTIONS.SPONSORS));
  const sponsors = sponsorsSnapshot.docs.map(s => s.data());

  // Initialize blood type stats
  const bloodTypeStats: Record<BloodType, { donors: number; requests: number }> = {
    'A+': { donors: 0, requests: 0 },
    'A-': { donors: 0, requests: 0 },
    'B+': { donors: 0, requests: 0 },
    'B-': { donors: 0, requests: 0 },
    'O+': { donors: 0, requests: 0 },
    'O-': { donors: 0, requests: 0 },
    'AB+': { donors: 0, requests: 0 },
    'AB-': { donors: 0, requests: 0 },
  };

  // Count donors by blood type (only verified and active)
  donors.forEach(donor => {
    if (donor.bloodType && donor.status === 'Active' && donor.isVerified) {
      bloodTypeStats[donor.bloodType as BloodType].donors++;
    }
  });

  // Count requests by blood type (only active/searching)
  requests.forEach(request => {
    if (request.bloodType && request.status === 'Searching') {
      bloodTypeStats[request.bloodType as BloodType].requests++;
    }
  });

  // Count requests by urgency (only active)
  const activeRequests = requests.filter(r => r.status === 'Searching');
  const criticalRequests = activeRequests.filter(r => r.urgency === 'Critical').length;
  const highRequests = activeRequests.filter(r => r.urgency === 'High').length;
  const mediumRequests = activeRequests.filter(r => r.urgency === 'Standard').length;

  return {
    totalDonors: donors.length,
    activeDonors: donors.filter(d => d.status === 'Active' && d.isVerified).length,
    pendingDonors: donors.filter(d => d.status === 'Pending').length,
    onlineDonors: donors.filter(d => d.status === 'Active' && d.isAvailable && d.isVerified).length,
    totalRequests: requests.length,
    activeRequests: activeRequests.length,
    criticalRequests,
    highRequests,
    mediumRequests,
    lowRequests: 0, // Standard is used instead of Low
    totalDonations: donationsSnapshot.size,
    totalSponsors: sponsors.length,
    activeSponsors: sponsors.filter(s => s.status === 'Active').length,
    bloodTypeStats,
  };
}

// ============================================
// REAL-TIME LISTENERS
// ============================================

export function subscribeToStats(
  callback: (stats: DashboardStats) => void
): Unsubscribe {
  // Subscribe to donors collection
  const unsubDonors = onSnapshot(collection(db, COLLECTIONS.DONORS), async () => {
    const stats = await getDashboardStats();
    callback(stats);
  });

  return unsubDonors;
}

export function subscribeToCriticalRequests(
  callback: (requests: BloodRequest[]) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    where('status', '==', 'Searching'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const requests = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        requesterId: data.requesterId,
        patientName: data.patientName,
        bloodType: data.bloodType,
        urgency: data.urgency,
        hospital: data.hospital,
        location: data.location,
        geoLocation: data.geoLocation,
        address: data.address,
        notes: data.notes,
        status: data.status,
        unitsNeeded: data.unitsNeeded,
        unitsFulfilled: data.unitsFulfilled,
        donorsNotified: data.donorsNotified,
        acceptedDonorId: data.acceptedDonorId,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
      };
    });
    callback(requests);
  });
}

export function subscribeToPendingDonors(
  callback: (donors: Donor[]) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTIONS.DONORS),
    where('status', '==', 'Pending'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const donors = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        userId: data.userId,
        bloodType: data.bloodType,
        location: data.location,
        geoLocation: data.geoLocation,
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
    callback(donors);
  });
}

// ============================================
// GET ALL DONORS WITH USER NAMES
// ============================================

export interface DonorWithUser extends Donor {
  userName?: string;
  userEmail?: string;
}

export async function getAllDonorsWithUserInfo(): Promise<DonorWithUser[]> {
  const donorsSnapshot = await getDocs(collection(db, COLLECTIONS.DONORS));
  const donors: DonorWithUser[] = [];

  for (const donorDoc of donorsSnapshot.docs) {
    const data = donorDoc.data();
    let userName = 'Unknown';
    let userEmail = '';

    // Try to get user info
    try {
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, data.userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        userName = userData.name || 'Unknown';
        userEmail = userData.email || '';
      }
    } catch (e) {
      console.warn('Could not fetch user info for donor:', donorDoc.id);
    }

    donors.push({
      id: donorDoc.id,
      userId: data.userId,
      bloodType: data.bloodType,
      location: data.location,
      geoLocation: data.geoLocation,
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
      userName,
      userEmail,
    });
  }

  return donors;
}

// ============================================
// GET REQUEST HISTORY (for Admin)
// ============================================

export interface RequestWithPatient extends BloodRequest {
  patientEmail?: string;
}

export async function getAllRequestsWithHistory(): Promise<RequestWithPatient[]> {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  const snapshot = await getDocs(q);
  const requests: RequestWithPatient[] = [];

  for (const reqDoc of snapshot.docs) {
    const data = reqDoc.data();
    let patientEmail = '';

    try {
      const userDoc = await getDoc(doc(db, COLLECTIONS.USERS, data.requesterId));
      if (userDoc.exists()) {
        patientEmail = userDoc.data().email || '';
      }
    } catch (e) {
      // Ignore
    }

    requests.push({
      id: reqDoc.id,
      requesterId: data.requesterId,
      patientName: data.patientName,
      bloodType: data.bloodType,
      urgency: data.urgency,
      hospital: data.hospital,
      location: data.location,
      geoLocation: data.geoLocation,
      address: data.address,
      notes: data.notes,
      status: data.status,
      unitsNeeded: data.unitsNeeded,
      unitsFulfilled: data.unitsFulfilled,
      donorsNotified: data.donorsNotified,
      acceptedDonorId: data.acceptedDonorId,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
      patientEmail,
    });
  }

  return requests;
}

// ============================================
// Get Recent Activity (for Admin Dashboard)
// ============================================
export async function getRecentActivity(limitCount: number = 20): Promise<{
  type: 'request' | 'donation' | 'donor';
  message: string;
  timestamp: Date;
}[]> {
  const activity: { type: 'request' | 'donation' | 'donor'; message: string; timestamp: Date }[] = [];

  // Get recent requests
  const recentRequests = await getDocs(
    query(
      collection(db, COLLECTIONS.BLOOD_REQUESTS),
      orderBy('createdAt', 'desc'),
      limit(10)
    )
  );
  recentRequests.docs.forEach(doc => {
    const data = doc.data();
    activity.push({
      type: 'request',
      message: `New ${data.urgency} request for ${data.bloodType} at ${data.hospital}`,
      timestamp: data.createdAt?.toDate() || new Date(),
    });
  });

  // Get recent donations
  const recentDonations = await getDocs(
    query(
      collection(db, COLLECTIONS.DONATIONS),
      orderBy('date', 'desc'),
      limit(10)
    )
  );
  recentDonations.docs.forEach(doc => {
    const data = doc.data();
    activity.push({
      type: 'donation',
      message: `${data.type} donation at ${data.location}`,
      timestamp: data.date?.toDate() || new Date(),
    });
  });

  // Sort by timestamp and limit
  return activity
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, limitCount);
}
