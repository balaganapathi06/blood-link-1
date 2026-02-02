// ============================================
// BloodLink - Utility Functions
// Common utilities used across the application
// ============================================

import { Timestamp } from 'firebase/firestore';
import { BloodType, UrgencyLevel, DonorTier } from '../types';

// ============================================
// Date Utilities
// ============================================

/**
 * Convert Firestore Timestamp to Date
 */
export function timestampToDate(timestamp: Timestamp | null | undefined): Date | null {
  if (!timestamp) return null;
  return timestamp.toDate();
}

/**
 * Format date for display
 */
export function formatDate(date: Date | null, format: 'short' | 'long' | 'relative' = 'short'): string {
  if (!date) return 'N/A';

  switch (format) {
    case 'long':
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    case 'relative':
      return getRelativeTime(date);
    case 'short':
    default:
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
  }
}

/**
 * Get relative time string (e.g., "2 hours ago")
 */
export function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date, 'short');
}

/**
 * Calculate days until next eligible donation
 */
export function getDaysUntilEligible(lastDonation: Date | null, waitDays: number = 56): number {
  if (!lastDonation) return 0;
  
  const nextEligible = new Date(lastDonation);
  nextEligible.setDate(lastDonation.getDate() + waitDays);
  
  const today = new Date();
  const diffMs = nextEligible.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffMs / 86400000));
}

// ============================================
// Blood Type Utilities
// ============================================

/**
 * Get urgency color class
 */
export function getUrgencyColor(urgency: UrgencyLevel): {
  text: string;
  bg: string;
  border: string;
} {
  switch (urgency) {
    case 'Critical':
      return { text: 'text-primary', bg: 'bg-primary', border: 'border-primary' };
    case 'High':
      return { text: 'text-warning', bg: 'bg-warning', border: 'border-warning' };
    case 'Standard':
    default:
      return { text: 'text-slate-400', bg: 'bg-slate-600', border: 'border-slate-600' };
  }
}

/**
 * Get donor tier info
 */
export function getDonorTierInfo(tier: DonorTier): {
  color: string;
  icon: string;
  minDonations: number;
  nextTier: DonorTier | null;
  donationsToNext: (current: number) => number;
} {
  switch (tier) {
    case 'Platinum':
      return {
        color: 'text-purple-400',
        icon: 'workspace_premium',
        minDonations: 25,
        nextTier: null,
        donationsToNext: () => 0,
      };
    case 'Gold':
      return {
        color: 'text-yellow-400',
        icon: 'military_tech',
        minDonations: 15,
        nextTier: 'Platinum',
        donationsToNext: (current) => 25 - current,
      };
    case 'Silver':
      return {
        color: 'text-slate-300',
        icon: 'stars',
        minDonations: 5,
        nextTier: 'Gold',
        donationsToNext: (current) => 15 - current,
      };
    case 'Bronze':
    default:
      return {
        color: 'text-amber-600',
        icon: 'star',
        minDonations: 0,
        nextTier: 'Silver',
        donationsToNext: (current) => 5 - current,
      };
  }
}

// ============================================
// Validation Utilities
// ============================================

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): {
  valid: boolean;
  message: string;
} {
  if (password.length < 6) {
    return { valid: false, message: 'Password must be at least 6 characters' };
  }
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true, message: '' };
}

// ============================================
// Number Utilities
// ============================================

/**
 * Format number with abbreviation (e.g., 1.2k)
 */
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
}

/**
 * Calculate percentage
 */
export function calculatePercentage(value: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
}

// ============================================
// String Utilities
// ============================================

/**
 * Truncate string with ellipsis
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
}

/**
 * Capitalize first letter
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Generate initials from name
 */
export function getInitials(name: string, maxLength: number = 2): string {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, maxLength)
    .join('');
}

// ============================================
// Error Handling
// ============================================

/**
 * Parse Firebase error message
 */
export function parseFirebaseError(error: any): string {
  const errorCode = error?.code || '';
  
  const errorMessages: Record<string, string> = {
    'auth/email-already-in-use': 'This email is already registered',
    'auth/invalid-email': 'Invalid email address',
    'auth/user-not-found': 'No account found with this email',
    'auth/wrong-password': 'Incorrect password',
    'auth/weak-password': 'Password is too weak',
    'auth/too-many-requests': 'Too many attempts. Please try again later',
    'auth/network-request-failed': 'Network error. Check your connection',
    'permission-denied': 'You do not have permission to perform this action',
  };

  return errorMessages[errorCode] || error?.message || 'An unexpected error occurred';
}

// ============================================
// Local Storage Utilities
// ============================================

/**
 * Save to local storage with JSON serialization
 */
export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Failed to save to localStorage:', error);
  }
}

/**
 * Load from local storage with JSON parsing
 */
export function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Failed to load from localStorage:', error);
    return defaultValue;
  }
}

/**
 * Remove from local storage
 */
export function removeFromStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Failed to remove from localStorage:', error);
  }
}
