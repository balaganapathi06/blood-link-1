// ============================================
// BloodLink - Location Components
// UI components for location detection
// ============================================

import React, { useState } from 'react';
import { GeoLocation, LocationPermissionStatus } from '../types';
import { formatLocationUpdateTime, getLocationDisplayText } from '../services/locationService';

// ============================================
// Location Permission Prompt
// ============================================
interface LocationPromptProps {
  role: 'donor' | 'patient';
  onAllow: () => Promise<void>;
  onSkip: () => void;
  isLoading: boolean;
}

export function LocationPermissionPrompt({
  role,
  onAllow,
  onSkip,
  isLoading,
}: LocationPromptProps) {
  const isDonor = role === 'donor';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-surface-card border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-fade-in">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="size-20 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl text-primary">
              location_on
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="text-xl font-bold text-white text-center mb-3">
          Enable Location Access
        </h3>
        <p className="text-slate-400 text-center text-sm leading-relaxed mb-6">
          {isDonor
            ? 'Allow location access to find nearby blood requests and help save lives in your area.'
            : 'Allow location access to find donors near you for faster response times.'}
        </p>

        {/* Privacy Note */}
        <div className="bg-white/5 rounded-xl p-4 mb-6 flex items-start gap-3">
          <span className="material-symbols-outlined text-success text-lg mt-0.5">
            shield
          </span>
          <p className="text-xs text-slate-400">
            Your location is only used for matching and is never shared publicly.
            You can update or remove it anytime.
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={onAllow}
            disabled={isLoading}
            className="w-full py-3.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <span className="material-symbols-outlined animate-spin">
                  progress_activity
                </span>
                Detecting Location...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">my_location</span>
                Allow Location
              </>
            )}
          </button>
          <button
            onClick={onSkip}
            disabled={isLoading}
            className="w-full py-3 text-slate-400 hover:text-white font-medium text-sm transition-colors"
          >
            Enter Location Manually
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================
// Manual Location Entry Form
// ============================================
interface ManualLocationFormProps {
  onSubmit: (city: string, state: string, pincode: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ManualLocationForm({
  onSubmit,
  onCancel,
  isLoading,
}: ManualLocationFormProps) {
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (city.trim() && state.trim()) {
      onSubmit(city.trim(), state.trim(), pincode.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-surface-card border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-fade-in">
        <h3 className="text-xl font-bold text-white mb-6">Enter Your Location</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase text-slate-500 block mb-2">
              City *
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., New York"
              className="w-full bg-background-dark border border-white/10 rounded-xl p-3 text-white placeholder-slate-500 focus:border-primary focus:outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-slate-500 block mb-2">
              State *
            </label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="e.g., NY"
              className="w-full bg-background-dark border border-white/10 rounded-xl p-3 text-white placeholder-slate-500 focus:border-primary focus:outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-slate-500 block mb-2">
              Pincode (Optional)
            </label>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="e.g., 10001"
              className="w-full bg-background-dark border border-white/10 rounded-xl p-3 text-white placeholder-slate-500 focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-3 border border-white/10 text-slate-400 hover:text-white rounded-xl font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!city.trim() || !state.trim() || isLoading}
              className="flex-1 py-3 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
            >
              Save Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================
// Location Display Badge
// ============================================
interface LocationBadgeProps {
  location?: GeoLocation;
  showUpdateTime?: boolean;
  onUpdate?: () => void;
  compact?: boolean;
}

export function LocationBadge({
  location,
  showUpdateTime = false,
  onUpdate,
  compact = false,
}: LocationBadgeProps) {
  if (!location) {
    return (
      <button
        onClick={onUpdate}
        className="flex items-center gap-2 text-slate-500 hover:text-primary transition-colors"
      >
        <span className="material-symbols-outlined text-sm">location_off</span>
        <span className="text-xs font-medium">Set Location</span>
      </button>
    );
  }

  const displayText = getLocationDisplayText(location);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5 text-slate-400">
        <span className="material-symbols-outlined text-sm text-primary">
          location_on
        </span>
        <span className="text-xs truncate max-w-[120px]">{displayText}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">location_on</span>
        <div>
          <p className="text-sm font-medium text-white">{displayText}</p>
          {showUpdateTime && (
            <p className="text-xs text-slate-500">
              Updated {formatLocationUpdateTime(location.updatedAt)}
            </p>
          )}
        </div>
      </div>
      {onUpdate && (
        <button
          onClick={onUpdate}
          className="text-primary hover:text-primary/80 transition-colors"
          title="Update location"
        >
          <span className="material-symbols-outlined text-lg">refresh</span>
        </button>
      )}
    </div>
  );
}

// ============================================
// Distance Badge
// ============================================
interface DistanceBadgeProps {
  distanceKm: number;
  urgency?: 'Standard' | 'High' | 'Critical';
}

export function DistanceBadge({ distanceKm, urgency }: DistanceBadgeProps) {
  const formatDistance = (km: number): string => {
    if (km < 1) return `${Math.round(km * 1000)}m`;
    if (km < 10) return `${km.toFixed(1)}km`;
    return `${Math.round(km)}km`;
  };

  const getColor = () => {
    if (urgency === 'Critical') return 'bg-primary/20 text-primary';
    if (distanceKm <= 5) return 'bg-success/20 text-success';
    if (distanceKm <= 15) return 'bg-warning/20 text-warning';
    return 'bg-slate-500/20 text-slate-400';
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${getColor()}`}
    >
      <span className="material-symbols-outlined text-xs">near_me</span>
      {formatDistance(distanceKm)} away
    </span>
  );
}

// ============================================
// Location Status Indicator
// ============================================
interface LocationStatusProps {
  permissionStatus: LocationPermissionStatus;
  location?: GeoLocation;
  onRequestLocation: () => void;
  isLoading?: boolean;
}

export function LocationStatus({
  permissionStatus,
  location,
  onRequestLocation,
  isLoading,
}: LocationStatusProps) {
  if (permissionStatus === 'unavailable') {
    return (
      <div className="flex items-center gap-2 text-slate-500 text-sm">
        <span className="material-symbols-outlined text-lg">location_disabled</span>
        <span>Location not available</span>
      </div>
    );
  }

  if (permissionStatus === 'denied') {
    return (
      <div className="bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-start gap-3">
        <span className="material-symbols-outlined text-warning">warning</span>
        <div className="flex-1">
          <p className="text-sm text-white font-medium">Location Access Denied</p>
          <p className="text-xs text-slate-400 mt-1">
            Enable location in your browser settings to find nearby requests.
          </p>
        </div>
      </div>
    );
  }

  if (location) {
    return (
      <div className="bg-success/10 border border-success/20 rounded-xl p-4">
        <LocationBadge
          location={location}
          showUpdateTime
          onUpdate={onRequestLocation}
        />
      </div>
    );
  }

  return (
    <button
      onClick={onRequestLocation}
      disabled={isLoading}
      className="w-full bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-4 flex items-center justify-center gap-2 text-primary font-medium transition-colors disabled:opacity-50"
    >
      {isLoading ? (
        <>
          <span className="material-symbols-outlined animate-spin">
            progress_activity
          </span>
          Detecting...
        </>
      ) : (
        <>
          <span className="material-symbols-outlined">my_location</span>
          Detect My Location
        </>
      )}
    </button>
  );
}

export default {
  LocationPermissionPrompt,
  ManualLocationForm,
  LocationBadge,
  DistanceBadge,
  LocationStatus,
};
