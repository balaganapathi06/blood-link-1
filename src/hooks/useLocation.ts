// ============================================
// BloodLink - useLocation Hook
// Manages location state and permissions
// ============================================

import { useState, useCallback, useEffect } from 'react';
import { GeoLocation, LocationPermissionStatus } from '../types';
import {
  isGeolocationAvailable,
  checkLocationPermission,
  getFullLocation,
  createManualLocation,
} from '../services/locationService';

interface UseLocationResult {
  // Current location state
  location: GeoLocation | null;
  isLoading: boolean;
  error: string | null;
  permissionStatus: LocationPermissionStatus;
  
  // Actions
  requestLocation: () => Promise<GeoLocation | null>;
  setManualLocation: (city: string, state: string, pincode?: string) => void;
  clearLocation: () => void;
  clearError: () => void;
}

export function useLocation(initialLocation?: GeoLocation): UseLocationResult {
  const [location, setLocation] = useState<GeoLocation | null>(initialLocation || null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<LocationPermissionStatus>('prompt');

  // Check permission status on mount
  useEffect(() => {
    const checkPermission = async () => {
      const status = await checkLocationPermission();
      setPermissionStatus(status);
    };
    checkPermission();
  }, []);

  // Request location from browser
  const requestLocation = useCallback(async (): Promise<GeoLocation | null> => {
    if (!isGeolocationAvailable()) {
      setError('Location is not supported by this browser');
      setPermissionStatus('unavailable');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const geoLocation = await getFullLocation();
      setLocation(geoLocation);
      setPermissionStatus('granted');
      return geoLocation;
    } catch (err: any) {
      console.error('[useLocation] Error:', err);
      setError(err.message || 'Failed to get location');
      
      if (err.message?.includes('denied')) {
        setPermissionStatus('denied');
      }
      
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Set manual location
  const setManualLocation = useCallback((city: string, state: string, pincode?: string) => {
    const manualLoc = createManualLocation(city, state, pincode);
    setLocation(manualLoc);
    setError(null);
  }, []);

  // Clear location
  const clearLocation = useCallback(() => {
    setLocation(null);
    setError(null);
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    location,
    isLoading,
    error,
    permissionStatus,
    requestLocation,
    setManualLocation,
    clearLocation,
    clearError,
  };
}

export default useLocation;
