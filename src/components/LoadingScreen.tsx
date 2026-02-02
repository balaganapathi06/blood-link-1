// ============================================
// BloodLink - Loading Screen Component
// Responsive loading state for all devices
// ============================================

import React from 'react';

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = 'Loading BloodLink...' }: LoadingScreenProps) {
  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-background-dark p-4">
      <div className="text-center">
        {/* Animated Logo */}
        <div className="relative">
          <div className="size-24 sm:size-28 md:size-32 rounded-full bg-primary/20 flex items-center justify-center mx-auto animate-pulse">
            <span className="material-symbols-outlined text-5xl sm:text-6xl text-primary">
              bloodtype
            </span>
          </div>
          {/* Spinning ring */}
          <div className="absolute inset-0 size-24 sm:size-28 md:size-32 mx-auto rounded-full border-4 border-transparent border-t-primary animate-spin" />
        </div>
        
        {/* Loading text */}
        <p className="text-slate-400 mt-6 text-sm sm:text-base">{message}</p>
        
        {/* Loading dots */}
        <div className="flex justify-center gap-1 mt-4">
          <div className="size-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="size-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="size-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

export default LoadingScreen;
