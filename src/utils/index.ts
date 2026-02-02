// ============================================
// BloodLink - Utils Index
// Export all utility functions
// ============================================

export {
  // Date utilities
  timestampToDate,
  formatDate,
  getRelativeTime,
  getDaysUntilEligible,
  
  // Blood type utilities
  getUrgencyColor,
  getDonorTierInfo,
  
  // Validation utilities
  isValidEmail,
  isValidPhone,
  validatePassword,
  
  // Number utilities
  formatNumber,
  calculatePercentage,
  
  // String utilities
  truncate,
  capitalize,
  getInitials,
  
  // Error handling
  parseFirebaseError,
  
  // Storage utilities
  saveToStorage,
  loadFromStorage,
  removeFromStorage,
} from './helpers';
