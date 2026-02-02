// ============================================
// BloodLink - Campaign Service
// Handles sponsor campaigns and rewards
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
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { COLLECTIONS } from '../firebase/collections';
import {
  Campaign,
  RewardType,
  TargetAudience,
  Sponsor,
} from '../types';

// ============================================
// Create Campaign
// ============================================
export async function createCampaign(data: {
  sponsorId: string;
  sponsorName: string;
  title: string;
  subtitle: string;
  rewardType: RewardType;
  targetAudience: TargetAudience;
  totalRewards: number;
  valuePerReward: string;
  termsAndInstructions?: string;
  endDate?: Date;
}): Promise<Campaign> {
  // Determine icon and colors based on reward type
  let icon = 'card_giftcard';
  let color = 'text-primary';
  let bg = 'bg-primary';

  switch (data.rewardType) {
    case 'Coffee / Food':
      icon = 'local_cafe';
      color = 'text-success';
      bg = 'bg-success';
      break;
    case 'Physical Product':
      icon = 'shopping_bag';
      color = 'text-blue-400';
      bg = 'bg-blue-400';
      break;
    case 'Service Discount':
      icon = 'percent';
      color = 'text-purple-400';
      bg = 'bg-purple-400';
      break;
    case 'Transport Credit':
      icon = 'directions_car';
      color = 'text-warning';
      bg = 'bg-warning';
      break;
    case 'Charity Donation':
      icon = 'volunteer_activism';
      color = 'text-pink-400';
      bg = 'bg-pink-400';
      break;
  }

  const campaignData = {
    sponsorId: data.sponsorId,
    sponsorName: data.sponsorName,
    title: data.title,
    subtitle: data.subtitle,
    icon,
    color,
    bg,
    rewardType: data.rewardType,
    targetAudience: data.targetAudience,
    totalRewards: data.totalRewards,
    claimedCount: 0,
    valuePerReward: data.valuePerReward,
    termsAndInstructions: data.termsAndInstructions || '',
    active: true,
    endDate: data.endDate ? Timestamp.fromDate(data.endDate) : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, COLLECTIONS.CAMPAIGNS), campaignData);

  return {
    id: docRef.id,
    ...campaignData,
    endDate: data.endDate || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Campaign;
}

// ============================================
// Get Campaign by ID
// ============================================
export async function getCampaignById(campaignId: string): Promise<Campaign | null> {
  const campaignDoc = await getDoc(doc(db, COLLECTIONS.CAMPAIGNS, campaignId));
  if (!campaignDoc.exists()) return null;

  const data = campaignDoc.data();
  return {
    id: campaignDoc.id,
    sponsorId: data.sponsorId,
    sponsorName: data.sponsorName,
    title: data.title,
    subtitle: data.subtitle,
    icon: data.icon,
    color: data.color,
    bg: data.bg,
    rewardType: data.rewardType,
    targetAudience: data.targetAudience,
    totalRewards: data.totalRewards,
    claimedCount: data.claimedCount,
    valuePerReward: data.valuePerReward,
    termsAndInstructions: data.termsAndInstructions,
    active: data.active,
    endDate: data.endDate?.toDate() || null,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

// ============================================
// Get Active Campaigns (for Donors)
// ============================================
export async function getActiveCampaigns(): Promise<Campaign[]> {
  const q = query(
    collection(db, COLLECTIONS.CAMPAIGNS),
    where('active', '==', true),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      sponsorId: data.sponsorId,
      sponsorName: data.sponsorName,
      title: data.title,
      subtitle: data.subtitle,
      icon: data.icon,
      color: data.color,
      bg: data.bg,
      rewardType: data.rewardType,
      targetAudience: data.targetAudience,
      totalRewards: data.totalRewards,
      claimedCount: data.claimedCount,
      valuePerReward: data.valuePerReward,
      termsAndInstructions: data.termsAndInstructions,
      active: data.active,
      endDate: data.endDate?.toDate() || null,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });
}

// ============================================
// Get Campaigns by Sponsor
// ============================================
export async function getCampaignsBySponsor(sponsorId: string): Promise<Campaign[]> {
  const q = query(
    collection(db, COLLECTIONS.CAMPAIGNS),
    where('sponsorId', '==', sponsorId),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      sponsorId: data.sponsorId,
      sponsorName: data.sponsorName,
      title: data.title,
      subtitle: data.subtitle,
      icon: data.icon,
      color: data.color,
      bg: data.bg,
      rewardType: data.rewardType,
      targetAudience: data.targetAudience,
      totalRewards: data.totalRewards,
      claimedCount: data.claimedCount,
      valuePerReward: data.valuePerReward,
      termsAndInstructions: data.termsAndInstructions,
      active: data.active,
      endDate: data.endDate?.toDate() || null,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    };
  });
}

// ============================================
// Update Campaign
// ============================================
export async function updateCampaign(
  campaignId: string,
  updates: Partial<Pick<Campaign, 'title' | 'subtitle' | 'active' | 'termsAndInstructions'>>
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.CAMPAIGNS, campaignId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Toggle Campaign Active Status
// ============================================
export async function toggleCampaignStatus(campaignId: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.CAMPAIGNS, campaignId), {
    active,
    updatedAt: serverTimestamp(),
  });
}

// ============================================
// Claim Campaign Reward
// ============================================
export async function claimCampaignReward(
  campaignId: string, 
  donorId: string
): Promise<{ success: boolean; message: string }> {
  const campaign = await getCampaignById(campaignId);
  
  if (!campaign) {
    return { success: false, message: 'Campaign not found' };
  }

  if (!campaign.active) {
    return { success: false, message: 'Campaign is no longer active' };
  }

  if (campaign.claimedCount >= campaign.totalRewards) {
    return { success: false, message: 'All rewards have been claimed' };
  }

  // Check end date
  if (campaign.endDate && campaign.endDate < new Date()) {
    return { success: false, message: 'Campaign has ended' };
  }

  // Increment claimed count
  await updateDoc(doc(db, COLLECTIONS.CAMPAIGNS, campaignId), {
    claimedCount: campaign.claimedCount + 1,
    updatedAt: serverTimestamp(),
  });

  // Update sponsor contribution
  const sponsorDoc = await getDoc(doc(db, COLLECTIONS.SPONSORS, campaign.sponsorId));
  if (sponsorDoc.exists()) {
    const sponsorData = sponsorDoc.data();
    await updateDoc(doc(db, COLLECTIONS.SPONSORS, campaign.sponsorId), {
      contribution: (sponsorData.contribution || 0) + 1,
      updatedAt: serverTimestamp(),
    });
  }

  return { success: true, message: 'Reward claimed successfully!' };
}

// ============================================
// Delete Campaign
// ============================================
export async function deleteCampaign(campaignId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.CAMPAIGNS, campaignId));
}

// ============================================
// Get Campaign Statistics (for Sponsor Dashboard)
// ============================================
export async function getCampaignStats(sponsorId: string): Promise<{
  totalCampaigns: number;
  activeCampaigns: number;
  totalRewardsClaimed: number;
  totalRewardsAvailable: number;
}> {
  const campaigns = await getCampaignsBySponsor(sponsorId);
  
  return {
    totalCampaigns: campaigns.length,
    activeCampaigns: campaigns.filter(c => c.active).length,
    totalRewardsClaimed: campaigns.reduce((sum, c) => sum + c.claimedCount, 0),
    totalRewardsAvailable: campaigns.reduce((sum, c) => sum + c.totalRewards, 0),
  };
}
