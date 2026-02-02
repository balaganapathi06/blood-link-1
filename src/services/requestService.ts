// ============================================
// BloodLink - Blood Request Service
// Handles all blood request operations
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
  BloodRequest,
  BloodType,
  UrgencyLevel,
  RequestStatus,
  GeoLocation,
} from '../types';
import { getAvailableDonorsByBloodType } from './donorService';

// ============================================
// Create Blood Request
// ============================================
export async function createBloodRequest(data: {
  requesterId: string;
  patientName: string;
  bloodType: BloodType;
  urgency: UrgencyLevel;
  hospital: string;
  location: string;
  address: string;
  notes?: string;
  unitsNeeded?: number;
  geoLocation?: GeoLocation;
}): Promise<BloodRequest> {
  // Get compatible donors count for notification
  const compatibleDonors = await getAvailableDonorsByBloodType(data.bloodType);
  
  const requestData: any = {
    requesterId: data.requesterId,
    patientName: data.patientName,
    bloodType: data.bloodType,
    urgency: data.urgency,
    hospital: data.hospital,
    location: data.location,
    address: data.address,
    notes: data.notes || '',
    status: 'Searching' as RequestStatus,
    unitsNeeded: data.unitsNeeded || 1,
    unitsFulfilled: 0,
    donorsNotified: compatibleDonors.length,
    acceptedDonorId: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Add geoLocation if provided
  if (data.geoLocation) {
    requestData.geoLocation = {
      lat: data.geoLocation.lat,
      lng: data.geoLocation.lng,
      city: data.geoLocation.city,
      state: data.geoLocation.state,
      pincode: data.geoLocation.pincode,
      address: data.geoLocation.address || '',
      updatedAt: serverTimestamp(),
    };
  }

  const docRef = await addDoc(collection(db, COLLECTIONS.BLOOD_REQUESTS), requestData);
  
  return {
    id: docRef.id,
    ...requestData,
    geoLocation: data.geoLocation,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as BloodRequest;
}

// ============================================
// Get Blood Request by ID
// ============================================
export async function getBloodRequestById(requestId: string): Promise<BloodRequest | null> {
  const requestDoc = await getDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId));
  if (!requestDoc.exists()) return null;

  const data = requestDoc.data();
  return {
    id: requestDoc.id,
    requesterId: data.requesterId,
    patientName: data.patientName,
    bloodType: data.bloodType,
    urgency: data.urgency,
    hospital: data.hospital,
    location: data.location,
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
}

// ============================================
// Get All Active Blood Requests (for Donors)
// ============================================
export async function getActiveBloodRequests(): Promise<BloodRequest[]> {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    where('status', '==', 'Searching'),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      requesterId: data.requesterId,
      patientName: data.patientName,
      bloodType: data.bloodType,
      urgency: data.urgency,
      hospital: data.hospital,
      location: data.location,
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
}

// ============================================
// Get Blood Requests by Requester (Patient)
// ============================================
export async function getRequestsByRequester(requesterId: string): Promise<BloodRequest[]> {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    where('requesterId', '==', requesterId),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      requesterId: data.requesterId,
      patientName: data.patientName,
      bloodType: data.bloodType,
      urgency: data.urgency,
      hospital: data.hospital,
      location: data.location,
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
}

// ============================================
// Subscribe to Blood Requests by Requester (Real-time)
// ============================================
export function subscribeToRequesterRequests(
  requesterId: string,
  onUpdate: (requests: BloodRequest[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    where('requesterId', '==', requesterId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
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
          address: data.address,
          notes: data.notes,
          status: data.status,
          unitsNeeded: data.unitsNeeded,
          unitsFulfilled: data.unitsFulfilled,
          donorsNotified: data.donorsNotified,
          acceptedDonorId: data.acceptedDonorId,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
        } as BloodRequest;
      });
      onUpdate(requests);
    },
    (error) => {
      console.error('[requestService] Subscription error:', error);
      if (onError) onError(error);
    }
  );
}

// ============================================
// Get Critical Blood Requests (for Admin)
// ============================================
export async function getCriticalRequests(): Promise<BloodRequest[]> {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    where('urgency', '==', 'Critical'),
    where('status', '==', 'Searching'),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      requesterId: data.requesterId,
      patientName: data.patientName,
      bloodType: data.bloodType,
      urgency: data.urgency,
      hospital: data.hospital,
      location: data.location,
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
}

// ============================================
// Get All Blood Requests (for Admin)
// ============================================
export async function getAllBloodRequests(): Promise<BloodRequest[]> {
  const q = query(
    collection(db, COLLECTIONS.BLOOD_REQUESTS),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      requesterId: data.requesterId,
      patientName: data.patientName,
      bloodType: data.bloodType,
      urgency: data.urgency,
      hospital: data.hospital,
      location: data.location,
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
}

// ============================================
// Search Blood Requests
// ============================================
export async function searchBloodRequests(filters: {
  bloodType?: BloodType;
  urgency?: UrgencyLevel;
  status?: RequestStatus;
  location?: string;
}): Promise<BloodRequest[]> {
  let q = query(collection(db, COLLECTIONS.BLOOD_REQUESTS));

  // Build query based on filters
  const constraints: any[] = [];
  
  if (filters.bloodType) {
    constraints.push(where('bloodType', '==', filters.bloodType));
  }
  if (filters.urgency) {
    constraints.push(where('urgency', '==', filters.urgency));
  }
  if (filters.status) {
    constraints.push(where('status', '==', filters.status));
  }

  constraints.push(orderBy('createdAt', 'desc'));

  q = query(collection(db, COLLECTIONS.BLOOD_REQUESTS), ...constraints);

  const snapshot = await getDocs(q);
  let results = snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      requesterId: data.requesterId,
      patientName: data.patientName,
      bloodType: data.bloodType,
      urgency: data.urgency,
      hospital: data.hospital,
      location: data.location,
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

  // Client-side filter for location (Firestore doesn't support partial string matching)
  if (filters.location) {
    const locationLower = filters.location.toLowerCase();
    results = results.filter(r => 
      r.location.toLowerCase().includes(locationLower) ||
      r.hospital.toLowerCase().includes(locationLower)
    );
  }

  return results;
}

// ============================================
// Update Blood Request Status
// ============================================
export async function updateRequestStatus(
  requestId: string, 
  status: RequestStatus,
  acceptedDonorId?: string
): Promise<void> {
  const updates: any = {
    status,
    updatedAt: serverTimestamp(),
  };

  if (acceptedDonorId) {
    updates.acceptedDonorId = acceptedDonorId;
  }

  await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), updates);
}

// ============================================
// Mark Request as Fulfilled
// ============================================
export async function markRequestFulfilled(requestId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
    status: 'Fulfilled',
    unitsFulfilled: 1,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Cancel Blood Request
// ============================================
export async function cancelRequest(requestId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
    status: 'Cancelled',
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Delete Blood Request (Admin only)
// ============================================
export async function deleteRequest(requestId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId));
}

// ============================================
// Get Request Statistics (for Admin Dashboard)
// ============================================
export async function getRequestStatistics(): Promise<{
  total: number;
  searching: number;
  accepted: number;
  fulfilled: number;
  cancelled: number;
  critical: number;
  high: number;
  standard: number;
}> {
  const snapshot = await getDocs(collection(db, COLLECTIONS.BLOOD_REQUESTS));
  
  const stats = {
    total: 0,
    searching: 0,
    accepted: 0,
    fulfilled: 0,
    cancelled: 0,
    critical: 0,
    high: 0,
    standard: 0,
  };

  snapshot.docs.forEach(doc => {
    const data = doc.data();
    stats.total++;

    // Count by status
    switch (data.status) {
      case 'Searching': stats.searching++; break;
      case 'Accepted': stats.accepted++; break;
      case 'Fulfilled': stats.fulfilled++; break;
      case 'Cancelled': stats.cancelled++; break;
    }

    // Count by urgency
    switch (data.urgency) {
      case 'Critical': stats.critical++; break;
      case 'High': stats.high++; break;
      case 'Standard': stats.standard++; break;
    }
  });

  return stats;
}

// ============================================
// Get Blood Type Demand Statistics
// ============================================
export async function getBloodTypeDemand(): Promise<Record<BloodType, number>> {
  const snapshot = await getDocs(
    query(
      collection(db, COLLECTIONS.BLOOD_REQUESTS),
      where('status', '==', 'Searching')
    )
  );

  const demand: Record<BloodType, number> = {
    'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0,
    'O+': 0, 'O-': 0, 'AB+': 0, 'AB-': 0,
  };

  snapshot.docs.forEach(doc => {
    const bloodType = doc.data().bloodType as BloodType;
    demand[bloodType]++;
  });

  return demand;
}
