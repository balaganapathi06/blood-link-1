// ============================================
// BloodLink - Sponsor Service
// Handles sponsor-specific operations
// ============================================

import {
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  collection,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';
import { Sponsor, SponsorTier, SponsorStatus } from '../types';
import { getCampaignsBySponsor, getCampaignStats } from './campaignService';

// ============================================
// Get Sponsor by ID
// ============================================
export async function getSponsorById(sponsorId: string): Promise<Sponsor | null> {
  const sponsorDoc = await getDoc(doc(db, COLLECTIONS.SPONSORS, sponsorId));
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
// Update Sponsor Profile
// ============================================
export async function updateSponsorProfile(
  sponsorId: string,
  updates: Partial<Pick<Sponsor, 'organizationName' | 'industry' | 'contactEmail'>>
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.SPONSORS, sponsorId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Calculate Sponsor Tier based on contribution
// ============================================
export function calculateSponsorTier(contribution: number): SponsorTier {
  if (contribution >= 1000) return 'Platinum';
  if (contribution >= 500) return 'Gold';
  return 'Silver';
}

// ============================================
// Update Sponsor Tier
// ============================================
export async function updateSponsorTier(sponsorId: string): Promise<void> {
  const sponsor = await getSponsorById(sponsorId);
  if (!sponsor) return;

  const newTier = calculateSponsorTier(sponsor.contribution);
  
  if (newTier !== sponsor.tier) {
    await updateDoc(doc(db, COLLECTIONS.SPONSORS, sponsorId), {
      tier: newTier,
      updatedAt: serverTimestamp(),
    });
  }
}

// ============================================
// Get Sponsor Dashboard Data
// ============================================
export async function getSponsorDashboardData(sponsorId: string): Promise<{
  sponsor: Sponsor | null;
  campaigns: Awaited<ReturnType<typeof getCampaignsBySponsor>>;
  stats: Awaited<ReturnType<typeof getCampaignStats>>;
  impactMetrics: {
    donorsRewarded: number;
    livesImpacted: number;
    vouchersClaimed: number;
    brandViews: number;
  };
}> {
  const sponsor = await getSponsorById(sponsorId);
  const campaigns = await getCampaignsBySponsor(sponsorId);
  const stats = await getCampaignStats(sponsorId);

  // Calculate impact metrics
  const totalClaimed = campaigns.reduce((sum, c) => sum + c.claimedCount, 0);
  
  return {
    sponsor,
    campaigns,
    stats,
    impactMetrics: {
      donorsRewarded: totalClaimed,
      livesImpacted: totalClaimed * 3, // Each donation saves ~3 lives
      vouchersClaimed: totalClaimed,
      brandViews: totalClaimed * 10, // Estimated views per claim
    },
  };
}

// ============================================
// Get Top Sponsors (for Admin)
// ============================================
export async function getTopSponsors(limitCount: number = 10): Promise<Sponsor[]> {
  const q = query(
    collection(db, COLLECTIONS.SPONSORS),
    where('status', '==', 'Active'),
    orderBy('contribution', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.slice(0, limitCount).map(doc => {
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

// ============================================
// Link Sponsor to Emergency Request
// ============================================
export async function linkSponsorToEmergency(
  sponsorId: string, 
  requestId: string
): Promise<void> {
  // This creates a record linking sponsor support to emergency requests
  // Could be used for sponsor recognition or incentive tracking
  await updateDoc(doc(db, COLLECTIONS.BLOOD_REQUESTS, requestId), {
    linkedSponsorId: sponsorId,
    updatedAt: serverTimestamp(),
  });
}
