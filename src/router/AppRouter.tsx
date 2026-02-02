// ============================================
// BloodLink - App Router
// State-based routing with auth & role detection
// No browser back button dependency
// ============================================

import React, { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

// ============================================
// Route Types
// ============================================
export type AuthRole = 'donor' | 'patient' | 'sponsor' | 'admin';

export type AppRoute = 
  | 'loading'
  | 'landing'
  | 'auth-donor'
  | 'auth-requester'
  | 'auth-sponsor'
  | 'auth-admin'
  | 'onboarding'
  | 'donor-dashboard'
  | 'patient-dashboard'
  | 'sponsor-dashboard'
  | 'admin-dashboard';

export interface RouterState {
  currentRoute: AppRoute;
  userRole: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  needsOnboarding: boolean;
}

// ============================================
// Route Resolver - Determines correct route based on state
// ============================================
export function useAppRouter(): RouterState {
  const { user, loading, needsOnboarding } = useAuth();

  const routerState = useMemo<RouterState>(() => {
    console.log('[Router] Computing route - user:', user ? `role=${user.role}, onboardingComplete=${user.isOnboardingComplete}` : 'null', 
      'loading:', loading, 'needsOnboarding:', needsOnboarding);

    // Still loading auth state
    if (loading) {
      console.log('[Router] -> loading');
      return {
        currentRoute: 'loading',
        userRole: null,
        isAuthenticated: false,
        isLoading: true,
        needsOnboarding: false,
      };
    }

    // Not authenticated - show landing
    if (!user) {
      console.log('[Router] -> landing (no user)');
      return {
        currentRoute: 'landing',
        userRole: null,
        isAuthenticated: false,
        isLoading: false,
        needsOnboarding: false,
      };
    }

    // Use user.isOnboardingComplete as source of truth (not context state)
    // This prevents any state sync issues
    const needsOnboardingActual = user.role !== 'admin' && !user.isOnboardingComplete;
    
    // Authenticated but needs onboarding
    if (needsOnboardingActual) {
      console.log('[Router] -> onboarding (user.isOnboardingComplete:', user.isOnboardingComplete, ')');
      return {
        currentRoute: 'onboarding',
        userRole: user.role,
        isAuthenticated: true,
        isLoading: false,
        needsOnboarding: true,
      };
    }

    // Authenticated - route to role-specific dashboard
    let dashboardRoute: AppRoute;
    switch (user.role) {
      case 'donor':
        dashboardRoute = 'donor-dashboard';
        break;
      case 'patient':
        dashboardRoute = 'patient-dashboard';
        break;
      case 'sponsor':
        dashboardRoute = 'sponsor-dashboard';
        break;
      case 'admin':
        dashboardRoute = 'admin-dashboard';
        break;
      default:
        console.warn('[Router] Unknown role:', user.role);
        dashboardRoute = 'landing';
    }

    console.log('[Router] -> dashboard:', dashboardRoute);
    return {
      currentRoute: dashboardRoute,
      userRole: user.role,
      isAuthenticated: true,
      isLoading: false,
      needsOnboarding: false,
    };
  }, [user, loading, needsOnboarding]);

  return routerState;
}

// ============================================
// Role-First Navigation Hook
// For navigating to role-specific auth pages
// ============================================
export type RoleAuthRoute = 'auth-donor' | 'auth-requester' | 'auth-sponsor' | 'auth-admin' | null;

export function useRoleNavigation() {
  const [selectedRole, setSelectedRole] = React.useState<RoleAuthRoute>(null);

  const navigateToRoleAuth = (role: AuthRole) => {
    switch (role) {
      case 'donor':
        setSelectedRole('auth-donor');
        break;
      case 'patient':
        setSelectedRole('auth-requester');
        break;
      case 'sponsor':
        setSelectedRole('auth-sponsor');
        break;
      case 'admin':
        setSelectedRole('auth-admin');
        break;
    }
  };

  const navigateToLanding = () => setSelectedRole(null);
  
  const getAuthRole = (): AuthRole | null => {
    switch (selectedRole) {
      case 'auth-donor':
        return 'donor';
      case 'auth-requester':
        return 'patient';
      case 'auth-sponsor':
        return 'sponsor';
      case 'auth-admin':
        return 'admin';
      default:
        return null;
    }
  };

  return {
    selectedRole,
    navigateToRoleAuth,
    navigateToLanding,
    getAuthRole,
  };
}

// ============================================
// Manual Route Override Hook (Legacy - kept for compatibility)
// ============================================
export type ManualRoute = 'login' | 'register' | null;

export function useManualNavigation() {
  const [manualRoute, setManualRoute] = React.useState<ManualRoute>(null);

  const navigateToLogin = () => setManualRoute('login');
  const navigateToRegister = () => setManualRoute('register');
  const clearManualRoute = () => setManualRoute(null);

  return {
    manualRoute,
    navigateToLogin,
    navigateToRegister,
    clearManualRoute,
  };
}

// ============================================
// Get Dashboard Route for Role
// ============================================
export function getDashboardRoute(role: UserRole): AppRoute {
  switch (role) {
    case 'donor':
      return 'donor-dashboard';
    case 'patient':
      return 'patient-dashboard';
    case 'sponsor':
      return 'sponsor-dashboard';
    case 'admin':
      return 'admin-dashboard';
    default:
      return 'landing';
  }
}

// ============================================
// Get Auth Route for Role
// ============================================
export function getAuthRouteForRole(role: AuthRole): AppRoute {
  switch (role) {
    case 'donor':
      return 'auth-donor';
    case 'patient':
      return 'auth-requester';
    case 'sponsor':
      return 'auth-sponsor';
    case 'admin':
      return 'auth-admin';
    default:
      return 'landing';
  }
}
