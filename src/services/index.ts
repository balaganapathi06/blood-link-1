// ============================================
// BloodLink - Service Index
// Export all services from single entry point
// ============================================

// Auth Service - Core Functions
export {
  onAuthStateChange,
  getCurrentUser,
  setAuthPersistence,
  signIn,
  logOut,
  resetPassword,
  getUserProfile,
  checkOnboardingStatus,
  completeOnboarding,
  getDonorProfile,
  getPatientProfile,
  getSponsorProfile,
  registerDonor,
  registerPatient,
  registerSponsor,
  registerAdmin,
  getAllUsers,
  getUserCountByRole,
  toggleUserActiveStatus,
  getUserWithProfile,
  searchUsers,
  // Unified Reusable Auth API
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUserRole,
  protectRoute,
  getTargetDashboard,
  isAuthenticated,
  waitForAuthReady,
} from './authService';

// Types from Auth Service
export type { 
  UserSearchFilters, 
  PaginatedUsersResult,
  RegisterUserData,
  AuthResult,
  RouteDecision,
  ProtectRouteOptions,
  DashboardRoute,
} from './authService';

// Donor Service
export {
  getDonorById,
  getAllDonors,
  getAvailableDonorsByBloodType,
  updateDonorAvailability,
  updateDonorProfile,
  updateHealthCriteria,
  respondToRequest,
  getDonorTransactions,
  getDonorDonations,
  addPointsToDonor,
  spendPoints,
  calculateDonorTier,
  recordDonation,
} from './donorService';

// Request Service
export {
  createBloodRequest,
  getBloodRequestById,
  getActiveBloodRequests,
  getRequestsByRequester,
  getCriticalRequests,
  getAllBloodRequests,
  searchBloodRequests,
  updateRequestStatus,
  markRequestFulfilled,
  cancelRequest,
  deleteRequest,
  getRequestStatistics,
  getBloodTypeDemand,
} from './requestService';

// Campaign Service
export {
  createCampaign,
  getCampaignById,
  getActiveCampaigns,
  getCampaignsBySponsor,
  updateCampaign,
  toggleCampaignStatus,
  claimCampaignReward,
  deleteCampaign,
  getCampaignStats,
} from './campaignService';

// Sponsor Service
export {
  getSponsorById,
  updateSponsorProfile,
  calculateSponsorTier,
  updateSponsorTier,
  getSponsorDashboardData,
  getTopSponsors,
  linkSponsorToEmergency,
} from './sponsorService';

// Admin Service
export {
  verifyDonor,
  rejectDonor,
  removeDonor,
  getPendingDonors,
  getVerifiedDonors,
  approveRequest,
  rejectRequest,
  cancelRequestByAdmin,
  verifyDonation,
  getUnverifiedDonations,
  getAllDonations,
  getAllSponsors,
  updateSponsorStatus,
  getDashboardStats,
  getRecentActivity,
  createAdminLog,
  getAdminLogs,
  subscribeToStats,
  subscribeToCriticalRequests,
  subscribeToPendingDonors,
  getAllDonorsWithUserInfo,
  getAllRequestsWithHistory,
} from './adminService';

// Types from Admin Service
export type { DashboardStats, DonorWithUser, RequestWithPatient } from './adminService';

// Location Service
export {
  isGeolocationAvailable,
  checkLocationPermission,
  getCurrentPosition,
  reverseGeocode,
  getFullLocation,
  calculateDistance,
  formatDistance,
  updateDonorLocation,
  createManualLocation,
  filterByRadius,
  sortByDistance,
  getLocationDisplayText,
  formatLocationUpdateTime,
} from './locationService';

// Seed Service (Admin only)
export {
  seedHospitals,
  seedRewards,
  seedAllData,
} from './seedService';

// Cleanup Service (Admin only)
export {
  cleanupSeedHospitals,
  cleanupSeedRewards,
  cleanupAllMockData,
  cleanupOrphanedData,
  getCollectionStats,
  printCollectionStats,
} from './cleanupService';
