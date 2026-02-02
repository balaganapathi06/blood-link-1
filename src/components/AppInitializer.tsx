// ============================================
// BloodLink - App Initializer Component
// Handles Firebase initialization and auth state
// ============================================

import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { seedAllData } from '../services/seedService';

interface AppInitializerProps {
  children: React.ReactNode;
}

export function AppInitializer({ children }: AppInitializerProps) {
  const { user, loading } = useAuth();
  const [seeding, setSeeding] = useState(false);
  const [seedComplete, setSeedComplete] = useState(false);

  // Auto-seed data when admin logs in for the first time
  useEffect(() => {
    const seedDataForAdmin = async () => {
      if (user?.role === 'admin' && !seedComplete && !seeding) {
        setSeeding(true);
        try {
          const result = await seedAllData();
          console.log('🌱 Seed results:', result);
          setSeedComplete(true);
        } catch (error) {
          console.error('Seed error:', error);
        } finally {
          setSeeding(false);
        }
      }
    };

    seedDataForAdmin();
  }, [user, seedComplete, seeding]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-dark">
        <div className="text-center">
          <div className="size-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4 animate-pulse">
            <span className="material-symbols-outlined text-4xl text-primary">bloodtype</span>
          </div>
          <p className="text-slate-400">Loading BloodLink...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default AppInitializer;
