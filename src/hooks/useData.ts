// ============================================
// BloodLink - Custom Hooks
// Reusable hooks for data fetching and state
// ============================================

import { useState, useEffect, useCallback } from 'react';
import {
  BloodRequest,
  Campaign,
  Donor,
  Donation,
  PointTransaction,
  BloodType,
  UrgencyLevel,
  RequestStatus,
  User,
  UserRole,
} from '../types';
import {
  getActiveBloodRequests,
  getRequestsByRequester,
  getCriticalRequests,
  searchBloodRequests,
  getActiveCampaigns,
  getCampaignsBySponsor,
  getDonorById,
  getDonorDonations,
  getDonorTransactions,
  getAllDonors,
  getPendingDonors,
  getDashboardStats,
  getBloodTypeDemand,
  getAllUsers,
  getUserCountByRole,
  searchUsers,
  UserSearchFilters,
  PaginatedUsersResult,
} from '../services';
import { useAuth } from '../context/AuthContext';

// ============================================
// Blood Requests Hook
// ============================================
export function useBloodRequests(filters?: {
  bloodType?: BloodType;
  urgency?: UrgencyLevel;
  status?: RequestStatus;
  location?: string;
}) {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data: BloodRequest[];
      if (filters && Object.keys(filters).some(k => filters[k as keyof typeof filters])) {
        data = await searchBloodRequests(filters);
      } else {
        data = await getActiveBloodRequests();
      }
      
      setRequests(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  }, [filters?.bloodType, filters?.urgency, filters?.status, filters?.location]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return { requests, loading, error, refetch: fetchRequests };
}

// ============================================
// My Requests Hook (for Patients)
// ============================================
export function useMyRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getRequestsByRequester(user.id);
      setRequests(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return { requests, loading, error, refetch: fetchRequests };
}

// ============================================
// Critical Requests Hook (for Admin)
// ============================================
export function useCriticalRequests() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCriticalRequests();
      setRequests(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return { requests, loading, error, refetch: fetchRequests };
}

// ============================================
// Campaigns Hook
// ============================================
export function useCampaigns(sponsorId?: string) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data: Campaign[];
      if (sponsorId) {
        data = await getCampaignsBySponsor(sponsorId);
      } else {
        data = await getActiveCampaigns();
      }
      
      setCampaigns(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch campaigns');
    } finally {
      setLoading(false);
    }
  }, [sponsorId]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return { campaigns, loading, error, refetch: fetchCampaigns };
}

// ============================================
// Donor Profile Hook
// ============================================
export function useDonorProfile(donorId: string) {
  const [donor, setDonor] = useState<Donor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDonor = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDonorById(donorId);
      setDonor(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch donor');
    } finally {
      setLoading(false);
    }
  }, [donorId]);

  useEffect(() => {
    fetchDonor();
  }, [fetchDonor]);

  return { donor, loading, error, refetch: fetchDonor };
}

// ============================================
// Donor History Hook
// ============================================
export function useDonorHistory(donorId: string) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [donationData, transactionData] = await Promise.all([
        getDonorDonations(donorId),
        getDonorTransactions(donorId),
      ]);
      
      setDonations(donationData);
      setTransactions(transactionData);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch history');
    } finally {
      setLoading(false);
    }
  }, [donorId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return { donations, transactions, loading, error, refetch: fetchHistory };
}

// ============================================
// All Donors Hook (for Admin/Patient search)
// ============================================
export function useDonors(options?: { pendingOnly?: boolean }) {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDonors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data: Donor[];
      if (options?.pendingOnly) {
        data = await getPendingDonors();
      } else {
        data = await getAllDonors();
      }
      
      setDonors(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch donors');
    } finally {
      setLoading(false);
    }
  }, [options?.pendingOnly]);

  useEffect(() => {
    fetchDonors();
  }, [fetchDonors]);

  return { donors, loading, error, refetch: fetchDonors };
}

// ============================================
// Dashboard Stats Hook (for Admin)
// ============================================
export function useDashboardStats() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getDashboardStats>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getDashboardStats();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, error, refetch: fetchStats };
}

// ============================================
// Blood Type Demand Hook
// ============================================
export function useBloodTypeDemand() {
  const [demand, setDemand] = useState<Record<BloodType, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDemand = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getBloodTypeDemand();
      setDemand(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch demand');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDemand();
  }, [fetchDemand]);

  return { demand, loading, error, refetch: fetchDemand };
}

// ============================================
// Admin: All Users Hook with Pagination
// ============================================
export function useUsers(filters?: {
  role?: UserRole;
  isActive?: boolean;
  searchQuery?: string;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<any>(null);

  const fetchUsers = useCallback(async (loadMore: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      const searchFilters: UserSearchFilters = {
        role: filters?.role,
        isActive: filters?.isActive,
        searchQuery: filters?.searchQuery,
        limit: 25,
        startAfterDoc: loadMore ? lastDoc : undefined,
      };

      const result: PaginatedUsersResult = await getAllUsers(searchFilters);

      if (loadMore) {
        setUsers(prev => [...prev, ...result.users]);
      } else {
        setUsers(result.users);
      }

      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, [filters?.role, filters?.isActive, filters?.searchQuery, lastDoc]);

  useEffect(() => {
    fetchUsers(false);
  }, [filters?.role, filters?.isActive, filters?.searchQuery]);

  const loadMore = () => {
    if (hasMore && !loading) {
      fetchUsers(true);
    }
  };

  const refetch = () => {
    setLastDoc(null);
    fetchUsers(false);
  };

  return { users, loading, error, hasMore, loadMore, refetch };
}

// ============================================
// Admin: User Count by Role Hook
// ============================================
export function useUserCounts() {
  const [counts, setCounts] = useState<Record<UserRole, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCounts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getUserCountByRole();
      setCounts(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch user counts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  return { counts, loading, error, refetch: fetchCounts };
}

// ============================================
// Admin: Search Users Hook
// ============================================
export function useUserSearch() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (query: string, roleFilter?: UserRole) => {
    if (!query.trim()) {
      setUsers([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const results = await searchUsers(query, roleFilter);
      setUsers(results);
    } catch (err: any) {
      setError(err.message || 'Failed to search users');
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = () => setUsers([]);

  return { users, loading, error, search, clear };
}
