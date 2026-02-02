// ============================================
// BloodLink - Location Service
// Browser-based geolocation with reverse geocoding
// ============================================

import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { GeoLocation, LocationPermissionStatus } from '../types';

// Collection names
const COLLECTIONS = {
  DONORS: 'donors',
  BLOOD_REQUESTS: 'bloodRequests',
};

// ============================================
// Check if Geolocation is Available
// ============================================
export function isGeolocationAvailable(): boolean {
  return 'geolocation' in navigator;
}

// ============================================
// Check Location Permission Status
// ============================================
export async function checkLocationPermission(): Promise<LocationPermissionStatus> {
  if (!isGeolocationAvailable()) {
    return 'unavailable';
  }

  try {
    // Check if Permissions API is available
    if ('permissions' in navigator) {
      const result = await navigator.permissions.query({ name: 'geolocation' });
      return result.state as LocationPermissionStatus;
    }
    // Fallback - we'll need to actually request to know
    return 'prompt';
  } catch (err) {
    console.warn('[Location] Could not check permission status:', err);
    return 'prompt';
  }
}

// ============================================
// Get Current Position (Browser Geolocation API)
// ============================================
export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!isGeolocationAvailable()) {
      reject(new Error('Geolocation is not supported by this browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve(position),
      (error) => {
        let message = 'Failed to get location';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Location permission denied';
            break;
          case error.POSITION_UNAVAILABLE:
            message = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            message = 'Location request timed out';
            break;
        }
        reject(new Error(message));
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000, // Cache for 1 minute
      }
    );
  });
}

// ============================================
// Reverse Geocode - Get Address from Coordinates
// Uses free Nominatim API (OpenStreetMap)
// ============================================
export async function reverseGeocode(lat: number, lng: number): Promise<{
  city: string;
  state: string;
  pincode: string;
  address: string;
}> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'en',
          'User-Agent': 'BloodLink-App/1.0',
        },
      }
    );

    if (!response.ok) {
      throw new Error('Geocoding request failed');
    }

    const data = await response.json();
    const addr = data.address || {};

    return {
      city: addr.city || addr.town || addr.village || addr.county || 'Unknown',
      state: addr.state || addr.region || 'Unknown',
      pincode: addr.postcode || '',
      address: data.display_name || '',
    };
  } catch (err) {
    console.error('[Location] Reverse geocoding failed:', err);
    return {
      city: 'Unknown',
      state: 'Unknown',
      pincode: '',
      address: '',
    };
  }
}

// ============================================
// Get Full Location Data (Coordinates + Address)
// ============================================
export async function getFullLocation(): Promise<GeoLocation> {
  console.log('[Location] Getting full location...');
  
  const position = await getCurrentPosition();
  const { latitude, longitude } = position.coords;
  
  console.log('[Location] Got coordinates:', latitude, longitude);
  
  const addressData = await reverseGeocode(latitude, longitude);
  
  console.log('[Location] Got address:', addressData);
  
  return {
    lat: latitude,
    lng: longitude,
    city: addressData.city,
    state: addressData.state,
    pincode: addressData.pincode,
    address: addressData.address,
    updatedAt: new Date(),
  };
}

// ============================================
// Calculate Distance Between Two Points (Haversine Formula)
// Returns distance in kilometers
// ============================================
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  
  return R * c; // Distance in km
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// ============================================
// Format Distance for Display
// ============================================
export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)}km`;
  }
  return `${Math.round(km)}km`;
}

// ============================================
// Update Donor Location in Firestore
// ============================================
export async function updateDonorLocation(
  donorId: string,
  geoLocation: GeoLocation
): Promise<void> {
  console.log('[Location] Updating donor location in Firestore:', donorId);
  
  const donorRef = doc(db, COLLECTIONS.DONORS, donorId);
  await updateDoc(donorRef, {
    geoLocation: {
      lat: geoLocation.lat,
      lng: geoLocation.lng,
      city: geoLocation.city,
      state: geoLocation.state,
      pincode: geoLocation.pincode,
      address: geoLocation.address || '',
      updatedAt: serverTimestamp(),
    },
    // Also update legacy location field for compatibility
    location: `${geoLocation.city}, ${geoLocation.state}`,
    updatedAt: serverTimestamp(),
  });
  
  console.log('[Location] Donor location updated successfully');
}

// ============================================
// Create Manual Location Entry
// ============================================
export function createManualLocation(
  city: string,
  state: string,
  pincode?: string
): GeoLocation {
  return {
    lat: 0,  // No coordinates for manual entry
    lng: 0,
    city,
    state,
    pincode: pincode || '',
    address: `${city}, ${state}${pincode ? ` ${pincode}` : ''}`,
    updatedAt: new Date(),
  };
}

// ============================================
// Filter Items by Distance Radius
// ============================================
export function filterByRadius<T extends { geoLocation?: GeoLocation }>(
  items: T[],
  centerLat: number,
  centerLng: number,
  radiusKm: number
): (T & { distance: number })[] {
  return items
    .filter((item) => item.geoLocation?.lat && item.geoLocation?.lng)
    .map((item) => ({
      ...item,
      distance: calculateDistance(
        centerLat,
        centerLng,
        item.geoLocation!.lat,
        item.geoLocation!.lng
      ),
    }))
    .filter((item) => item.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}

// ============================================
// Sort Items by Distance
// ============================================
export function sortByDistance<T extends { geoLocation?: GeoLocation }>(
  items: T[],
  centerLat: number,
  centerLng: number
): (T & { distance: number })[] {
  return items
    .map((item) => ({
      ...item,
      distance: item.geoLocation?.lat && item.geoLocation?.lng
        ? calculateDistance(
            centerLat,
            centerLng,
            item.geoLocation.lat,
            item.geoLocation.lng
          )
        : Infinity,
    }))
    .sort((a, b) => a.distance - b.distance);
}

// ============================================
// Get Location Display Text
// ============================================
export function getLocationDisplayText(geoLocation?: GeoLocation): string {
  if (!geoLocation) return 'Location not set';
  
  const parts = [];
  if (geoLocation.city && geoLocation.city !== 'Unknown') {
    parts.push(geoLocation.city);
  }
  if (geoLocation.state && geoLocation.state !== 'Unknown') {
    parts.push(geoLocation.state);
  }
  
  return parts.length > 0 ? parts.join(', ') : 'Location not available';
}

// ============================================
// Format Location Update Time
// ============================================
export function formatLocationUpdateTime(date?: Date): string {
  if (!date) return 'Never';
  
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString();
}
