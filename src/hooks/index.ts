// ============================================
// BloodLink - Hooks Index
// Export all hooks from single entry point
// ============================================

export { useAuth, useRequireAuth, AuthProvider } from '../context/AuthContext';
export {
  useBloodRequests,
  useMyRequests,
  useCriticalRequests,
  useCampaigns,
  useDonorProfile,
  useDonorHistory,
  useDonors,
  useDashboardStats,
  useBloodTypeDemand,
  useUsers,
  useUserCounts,
  useUserSearch,
} from './useData';

// Location Hook
export { useLocation } from './useLocation';
