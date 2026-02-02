import React, { useState, useEffect } from 'react';
import DonorDashboard from './pages/DonorDashboard';
import PatientRequestWizard from './pages/PatientRequestWizard';
import AdminCommandCenter from './pages/AdminCommandCenter';
import SponsorPortal from './pages/SponsorPortal';
import { useAuth } from './src/context/AuthContext';
import { LoadingScreen, Onboarding, RoleAuthPage } from './src/components';
import { useAppRouter, useRoleNavigation, type AuthRole } from './src/router';
import { seedAllData } from './src/services/seedService';

export interface Campaign {
  id: number;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  bg: string;
  stat1: string;
  stat2?: string;
  active: boolean;
  sponsorName: string;
}

export default function App() {
  const { user, logOut, loading } = useAuth();
  const routerState = useAppRouter();
  const { selectedRole, navigateToRoleAuth, navigateToLanding, getAuthRole } = useRoleNavigation();
  const [seedingDone, setSeedingDone] = useState(false);

  // Auto-seed data when admin logs in
  useEffect(() => {
    const doSeed = async () => {
      if (user?.role === 'admin' && !seedingDone) {
        try {
          await seedAllData();
          setSeedingDone(true);
          console.log('✅ Seed data complete');
        } catch (e) {
          console.log('Seed skipped or failed:', e);
        }
      }
    };
    doSeed();
  }, [user, seedingDone]);

  // Clear role selection when user authenticates
  useEffect(() => {
    if (user) {
      navigateToLanding();
    }
  }, [user]);

  // Handle logout - clears auth state, router auto-redirects to landing
  const handleLogout = async () => {
    await logOut();
  };

  // Centralized state for campaigns (will be replaced by Firestore)
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: 1,
      title: "Free Starbucks Coffee",
      subtitle: "For O+ Donors in Downtown",
      icon: "local_cafe",
      color: "text-success",
      bg: "bg-success",
      stat1: "45 claimed today",
      stat2: "Ends in 2 days",
      active: true,
      sponsorName: "Starbucks"
    },
    {
      id: 2,
      title: "$15 Ride Credit",
      subtitle: "For First-Time Donors",
      icon: "directions_car",
      color: "text-warning",
      bg: "bg-warning",
      stat1: "12 claimed today",
      stat2: "Ends in 5 days",
      active: true,
      sponsorName: "Uber"
    }
  ]);

  const handleAddCampaign = (newCampaign: Campaign) => {
    setCampaigns([...campaigns, newCampaign]);
  };

  // ============================================
  // Route Rendering - Based on Auth State
  // ============================================
  const renderContent = () => {
    // Debug logging
    console.log('[App] Render - routerState:', {
      currentRoute: routerState.currentRoute,
      isAuthenticated: routerState.isAuthenticated,
      isLoading: routerState.isLoading,
      userRole: routerState.userRole,
      needsOnboarding: routerState.needsOnboarding,
    });
    console.log('[App] Render - selectedRole:', selectedRole);
    console.log('[App] Render - user:', user ? `role=${user.role}, id=${user.id}` : 'null');

    // 1. Loading state - show loading screen
    if (routerState.isLoading) {
      return <LoadingScreen message="Loading BloodLink..." />;
    }

    // 2. Role-based auth page (when user selected a role from landing AND not authenticated)
    if (!routerState.isAuthenticated && selectedRole) {
      const authRole = getAuthRole();
      if (authRole) {
        return (
          <RoleAuthPage
            role={authRole}
            onSuccess={navigateToLanding}
            onBack={navigateToLanding}
          />
        );
      }
    }

    // 3. Route based on auth state
    console.log('[App] Routing to:', routerState.currentRoute);
    switch (routerState.currentRoute) {
      case 'loading':
        return <LoadingScreen />;

      case 'landing':
        return <LandingPage onSelectRole={navigateToRoleAuth} />;

      case 'onboarding':
        return <Onboarding role={routerState.userRole as 'donor' | 'patient' | 'sponsor'} />;

      case 'donor-dashboard':
        return <DonorDashboard onBack={handleLogout} campaigns={campaigns} />;

      case 'patient-dashboard':
        return <PatientRequestWizard onBack={handleLogout} />;

      case 'sponsor-dashboard':
        return (
          <SponsorPortal
            onBack={handleLogout}
            campaigns={campaigns}
            onAddCampaign={handleAddCampaign}
          />
        );

      case 'admin-dashboard':
        return <AdminCommandCenter onBack={handleLogout} />;

      default:
        console.warn('[App] Unknown route, showing landing:', routerState.currentRoute);
        return <LandingPage onSelectRole={navigateToRoleAuth} />;
    }
  };

  return (
    <div className="antialiased font-display bg-background-dark min-h-screen min-h-[100dvh]">
      {renderContent()}
    </div>
  );
}

// ============================================
// Landing Page Component - Role-First Design
// ============================================
interface LandingPageProps {
  onSelectRole: (role: AuthRole) => void;
}

function LandingPage({ onSelectRole }: LandingPageProps) {
  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col items-center justify-center p-4 sm:p-6 bg-background-dark text-white">
      {/* Hero Section */}
      <div className="text-center space-y-4 sm:space-y-6 max-w-2xl mx-auto mb-8 sm:mb-12">
        <div className="size-24 sm:size-32 rounded-full bg-primary/20 flex items-center justify-center mx-auto ring-4 sm:ring-8 ring-primary/10 shadow-[0_0_40px_rgba(226,29,72,0.4)]">
          <span className="material-symbols-outlined text-5xl sm:text-6xl text-primary">bloodtype</span>
        </div>
        <div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight mb-2 sm:mb-4">BloodLink</h1>
          <p className="text-slate-400 text-base sm:text-lg md:text-xl max-w-lg mx-auto leading-relaxed px-4">
            Connecting donors, patients, and hospitals in real-time.
          </p>
        </div>
      </div>

      {/* Role Selection Section */}
      <div className="w-full max-w-lg sm:max-w-xl md:max-w-2xl px-4">
        <p className="text-center text-slate-400 mb-4 sm:mb-6 text-sm sm:text-base font-medium">
          Select your role to continue
        </p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <RoleCard
            icon="volunteer_activism"
            title="Donor"
            description="Donate blood, save lives"
            color="text-primary"
            bgColor="bg-primary/20"
            hoverBorder="hover:border-primary/50"
            onClick={() => onSelectRole('donor')}
          />
          <RoleCard
            icon="emergency"
            title="Requester"
            description="Request blood for patients"
            color="text-warning"
            bgColor="bg-warning/20"
            hoverBorder="hover:border-warning/50"
            onClick={() => onSelectRole('patient')}
          />
          <RoleCard
            icon="handshake"
            title="Sponsor"
            description="Support with rewards"
            color="text-success"
            bgColor="bg-success/20"
            hoverBorder="hover:border-success/50"
            onClick={() => onSelectRole('sponsor')}
          />
          <RoleCard
            icon="admin_panel_settings"
            title="Admin"
            description="System administration"
            color="text-info"
            bgColor="bg-info/20"
            hoverBorder="hover:border-info/50"
            onClick={() => onSelectRole('admin')}
          />
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-auto pt-8 pb-4 sm:pb-6 text-slate-600 text-xs sm:text-sm">
        &copy; 2024 BloodLink Network
      </footer>
    </div>
  );
}

// ============================================
// Role Card Component
// ============================================
interface RoleCardProps {
  icon: string;
  title: string;
  description: string;
  color: string;
  bgColor: string;
  hoverBorder: string;
  onClick: () => void;
}

const RoleCard = ({ icon, title, description, color, bgColor, hoverBorder, onClick }: RoleCardProps) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-2 sm:gap-3 p-4 sm:p-6 bg-surface-card/50 backdrop-blur-sm rounded-2xl border border-white/5 ${hoverBorder} hover:bg-white/5 active:scale-[0.98] transition-all group touch-manipulation`}
  >
    <div className={`size-12 sm:size-16 rounded-full ${bgColor} flex items-center justify-center group-hover:scale-110 transition-transform ${color}`}>
      <span className="material-symbols-outlined text-2xl sm:text-3xl">{icon}</span>
    </div>
    <div className="text-center">
      <span className="text-base sm:text-lg font-semibold text-white group-hover:text-white block">{title}</span>
      <span className="text-xs sm:text-sm text-slate-500 group-hover:text-slate-400 hidden sm:block">{description}</span>
    </div>
  </button>
);