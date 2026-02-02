import React, { useState, useEffect } from 'react';
import { Campaign } from '../App';
import { useAuth } from '../src/context/AuthContext';
import { useLocation } from '../src/hooks/useLocation';
import {
    LocationPermissionPrompt,
    ManualLocationForm,
    LocationBadge,
    DistanceBadge
} from '../src/components/LocationComponents';
import { updateDonorLocation, calculateDistance, formatDistance } from '../src/services/locationService';
import { getDonorDonations, getDonorTransactions, respondToRequest } from '../src/services/donorService';
import { getActiveBloodRequests } from '../src/services/requestService';
import { GeoLocation, Donation, PointTransaction, BloodRequest } from '../src/types';

interface DonorDashboardProps {
    onBack: () => void;
    campaigns: Campaign[];
}

// Combined history item type
interface HistoryItem {
    id: string;
    title: string;
    date: Date;
    location: string;
    points: number;
    type: 'earn' | 'spend';
}

export default function DonorDashboard({ onBack, campaigns }: DonorDashboardProps) {
    const { user, donorProfile, logOut, refreshProfile, loading: authLoading } = useAuth();

    // Debug logging
    console.log('[DonorDashboard] Rendering - user:', user?.id, 'donorProfile:', donorProfile?.id, 'authLoading:', authLoading);

    const [isAvailable, setIsAvailable] = useState(donorProfile?.isAvailable ?? true);
    const [activeTab, setActiveTab] = useState('home');
    const [isEditing, setIsEditing] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Donation History State
    const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Location State
    const {
        location: currentLocation,
        isLoading: locationLoading,
        error: locationError,
        permissionStatus,
        requestLocation,
        setManualLocation,
    } = useLocation(donorProfile?.geoLocation);

    const [showLocationPrompt, setShowLocationPrompt] = useState(false);
    const [showManualLocationForm, setShowManualLocationForm] = useState(false);

    // Check if we should show location prompt on first load
    useEffect(() => {
        if (donorProfile && !donorProfile.geoLocation && permissionStatus === 'prompt') {
            // Show prompt after a short delay
            const timer = setTimeout(() => setShowLocationPrompt(true), 1500);
            return () => clearTimeout(timer);
        }
    }, [donorProfile, permissionStatus]);

    // Load donation and transaction history
    useEffect(() => {
        const loadHistory = async () => {
            if (!user?.id) return;

            setHistoryLoading(true);
            try {
                // Fetch both donations and transactions
                const [donations, transactions] = await Promise.all([
                    getDonorDonations(user.id),
                    getDonorTransactions(user.id),
                ]);

                // Convert donations to history items
                const donationItems: HistoryItem[] = donations.map(d => ({
                    id: d.id,
                    title: `${d.type} Donation`,
                    date: d.date,
                    location: d.location,
                    points: d.pointsEarned,
                    type: 'earn' as const,
                }));

                // Convert transactions to history items (filter out earn to avoid duplicates with donations)
                const spendItems: HistoryItem[] = transactions
                    .filter(t => t.type === 'spend')
                    .map(t => ({
                        id: t.id,
                        title: t.title,
                        date: t.date,
                        location: t.location,
                        points: t.points,
                        type: 'spend' as const,
                    }));

                // Combine and sort by date (newest first)
                const combined = [...donationItems, ...spendItems].sort(
                    (a, b) => b.date.getTime() - a.date.getTime()
                );

                setHistoryItems(combined);
            } catch (err) {
                console.error('[DonorDashboard] Failed to load history:', err);
            } finally {
                setHistoryLoading(false);
            }
        };

        loadHistory();
    }, [user?.id, donorProfile?.totalDonations]); // Reload when donations change

    // Request Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [bloodFilter, setBloodFilter] = useState('All');

    // Blood Requests from Firestore
    const [bloodRequests, setBloodRequests] = useState<BloodRequest[]>([]);
    const [requestsLoading, setRequestsLoading] = useState(false);

    // Fetch blood requests from Firestore
    useEffect(() => {
        const fetchRequests = async () => {
            setRequestsLoading(true);
            try {
                const requests = await getActiveBloodRequests();
                setBloodRequests(requests);
                console.log('[DonorDashboard] Fetched blood requests:', requests.length);
            } catch (err) {
                console.error('[DonorDashboard] Failed to fetch requests:', err);
            } finally {
                setRequestsLoading(false);
            }
        };

        fetchRequests();
        // Refresh every 30 seconds
        const interval = setInterval(fetchRequests, 30000);
        return () => clearInterval(interval);
    }, []);

    // Eligibility State - use donorProfile data
    // If no lastDonationDate, donor has never donated and is eligible
    const lastDonationDate = donorProfile?.lastDonationDate || null;
    const [healthCriteria, setHealthCriteria] = useState(donorProfile?.healthCriteria || {
        weight: true,
        health: true,
        travel: true,
        tattoo: true,
    });

    // Update availability when donorProfile changes
    useEffect(() => {
        if (donorProfile) {
            setIsAvailable(donorProfile.isAvailable);
            setHealthCriteria(donorProfile.healthCriteria);
        }
    }, [donorProfile]);

    // Handle location permission allow
    const handleAllowLocation = async () => {
        const loc = await requestLocation();
        if (loc && user) {
            // Save to Firestore
            await updateDonorLocation(user.id, loc);
        }
        setShowLocationPrompt(false);
    };

    // Handle manual location submit
    const handleManualLocationSubmit = async (city: string, state: string, pincode: string) => {
        setManualLocation(city, state, pincode);
        setShowManualLocationForm(false);
        setShowLocationPrompt(false);

        // Save to Firestore with manual location
        if (user) {
            const manualLoc: GeoLocation = {
                lat: 0,
                lng: 0,
                city,
                state,
                pincode,
                updatedAt: new Date(),
            };
            await updateDonorLocation(user.id, manualLoc);
        }
    };

    // Handle location update request
    const handleUpdateLocation = async () => {
        const loc = await requestLocation();
        if (loc && user) {
            await updateDonorLocation(user.id, loc);
        }
    };

    // Helper to calculate days remaining
    const calculateEligibility = () => {
        // If no last donation date, donor has never donated and is eligible
        if (!lastDonationDate) {
            return {
                isTimeEligible: true,
                daysRemaining: 0,
                nextDate: null
            };
        }

        const today = new Date();
        const lastDate = lastDonationDate instanceof Date ? lastDonationDate : new Date(lastDonationDate);
        const nextEligible = new Date(lastDate);
        nextEligible.setDate(lastDate.getDate() + 56); // 56 days for whole blood

        const diffTime = nextEligible.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        return {
            isTimeEligible: diffDays <= 0,
            daysRemaining: Math.max(0, diffDays),
            nextDate: nextEligible
        };
    };

    const eligibility = calculateEligibility();
    const healthCriteriaMet = Object.values(healthCriteria).every(Boolean);
    const isVerified = donorProfile?.isVerified ?? false;
    const allCriteriaMet = eligibility.isTimeEligible && healthCriteriaMet && isVerified;

    // Profile from auth context
    const profile = {
        name: user?.name || 'Donor',
        email: user?.email || '',
        phone: user?.phone || '',
        bloodType: donorProfile?.bloodType || 'O+',
        location: currentLocation || donorProfile?.geoLocation
            ? `${(currentLocation || donorProfile?.geoLocation)?.city}, ${(currentLocation || donorProfile?.geoLocation)?.state}`
            : donorProfile?.location || ''
    };

    // Helper to format time ago
    const formatTimeAgo = (date: Date): string => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        return `${diffDays}d ago`;
    };

    // Transform Firestore requests to display format with distance calculation
    const requests = bloodRequests.map(req => {
        const donorLoc = currentLocation || donorProfile?.geoLocation;
        const reqLat = req.geoLocation?.lat || 0;
        const reqLng = req.geoLocation?.lng || 0;
        const distance = donorLoc?.lat && donorLoc?.lng && reqLat && reqLng
            ? calculateDistance(donorLoc.lat, donorLoc.lng, reqLat, reqLng)
            : null;
        return {
            id: req.id,
            hospital: req.hospital,
            location: req.location,
            lat: reqLat,
            lng: reqLng,
            blood: req.bloodType,
            urgency: req.urgency as 'Standard' | 'High' | 'Critical',
            time: formatTimeAgo(req.createdAt),
            distance: distance !== null ? formatDistance(distance) : 'Unknown',
            distanceKm: distance,
            patientName: req.patientName,
        };
    }).sort((a, b) => {
        // Sort by distance if available, critical requests first
        if (a.urgency === 'Critical' && b.urgency !== 'Critical') return -1;
        if (b.urgency === 'Critical' && a.urgency !== 'Critical') return 1;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
    });

    // Blood Compatibility Logic
    const canDonate = (donorType: string, recipientType: string) => {
        const compatibility: Record<string, string[]> = {
            'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
            'O+': ['O+', 'A+', 'B+', 'AB+'],
            'A-': ['A-', 'A+', 'AB-', 'AB+'],
            'A+': ['A+', 'AB+'],
            'B-': ['B-', 'B+', 'AB-', 'AB+'],
            'B+': ['B+', 'AB+'],
            'AB-': ['AB-', 'AB+'],
            'AB+': ['AB+']
        };
        return compatibility[donorType]?.includes(recipientType) || false;
    };

    const filteredRequests = requests.filter(req => {
        const matchesSearch = req.hospital.toLowerCase().includes(searchQuery.toLowerCase()) ||
            req.location.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesBlood = bloodFilter === 'All' || req.blood === bloodFilter;
        return matchesSearch && matchesBlood;
    });

    const handleRespond = async (requestId: string, hospitalName: string) => {
        if (!donorProfile?.id) {
            alert('Error: Donor profile not found');
            return;
        }
        
        try {
            const result = await respondToRequest(donorProfile.id, requestId);
            if (result.success) {
                alert(`Response sent to ${hospitalName}. The patient has been notified!`);
                // Refresh requests to remove the accepted one
                const updatedRequests = await getActiveBloodRequests();
                setBloodRequests(updatedRequests);
            } else {
                alert(result.message);
            }
        } catch (err) {
            console.error('Failed to respond to request:', err);
            alert('Failed to respond to request. Please try again.');
        }
    };

    const handleLogout = async () => {
        await logOut();
        onBack();
    };

    // Donor stats from profile
    const donorStats = {
        totalDonations: donorProfile?.totalDonations || 0,
        livesSaved: donorProfile?.livesSaved || 0,
        reliabilityScore: donorProfile?.reliabilityScore || 0,
        donorTier: donorProfile?.donorTier || 'Bronze',
        points: donorProfile?.points || 0,
    };

    // Loading state - show loading UI
    if (authLoading) {
        return (
            <div className="min-h-screen bg-background-dark text-white flex items-center justify-center">
                <div className="text-center">
                    <span className="material-symbols-outlined text-primary text-5xl animate-spin">progress_activity</span>
                    <p className="mt-4 text-slate-400">Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    // No user - show error with redirect
    if (!user) {
        return (
            <div className="min-h-screen bg-background-dark text-white flex items-center justify-center">
                <div className="text-center">
                    <span className="material-symbols-outlined text-warning text-5xl">error</span>
                    <p className="mt-4 text-slate-400">Session expired. Please log in again.</p>
                    <button onClick={onBack} className="mt-4 bg-primary px-6 py-2 rounded-lg font-bold">
                        Go to Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background-dark text-white flex md:overflow-hidden">

            {/* Location Permission Prompt */}
            {showLocationPrompt && (
                <LocationPermissionPrompt
                    role="donor"
                    onAllow={handleAllowLocation}
                    onSkip={() => {
                        setShowLocationPrompt(false);
                        setShowManualLocationForm(true);
                    }}
                    isLoading={locationLoading}
                />
            )}

            {/* Manual Location Form */}
            {showManualLocationForm && (
                <ManualLocationForm
                    onSubmit={handleManualLocationSubmit}
                    onCancel={() => setShowManualLocationForm(false)}
                />
            )}

            {/* Desktop Sidebar */}
            <aside className="hidden md:flex w-64 flex-col bg-surface-card border-r border-white/5 h-screen sticky top-0">
                <div className="p-6 border-b border-white/5 flex items-center gap-3">
                    <div className="size-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined">bloodtype</span>
                    </div>
                    <span className="font-bold text-xl tracking-tight">BloodLink</span>
                </div>

                <nav className="flex-1 p-4 space-y-2">
                    <SidebarItem icon="home" label="Home" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
                    <SidebarItem icon="emergency" label="Blood Requests" active={activeTab === 'requests'} onClick={() => setActiveTab('requests')} />
                    <SidebarItem icon="redeem" label="Rewards" active={activeTab === 'rewards'} onClick={() => setActiveTab('rewards')} />
                    <SidebarItem icon="history" label="Donation History" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
                    <SidebarItem icon="person" label="Profile" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
                    <SidebarItem icon="settings" label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
                </nav>

                <div className="p-4 border-t border-white/5">
                    <button onClick={handleLogout} className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors w-full p-2 rounded-lg hover:bg-white/5">
                        <span className="material-symbols-outlined">logout</span>
                        <span className="font-bold text-sm">Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col h-screen overflow-y-auto relative bg-background-dark">
                {/* Mobile/Tablet Header */}
                <header className="sticky top-0 z-20 bg-background-dark/95 backdrop-blur-md p-4 md:px-8 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <img
                                src="https://picsum.photos/100/100?random=1"
                                alt="User"
                                className="size-10 rounded-full border-2 border-primary object-cover"
                            />
                            <div className="absolute bottom-0 right-0 size-3 bg-green-500 rounded-full border-2 border-background-dark"></div>
                        </div>
                        <div>
                            <p className="text-xs text-slate-400">Welcome back,</p>
                            <h2 className="text-lg font-bold">{profile.name}</h2>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button onClick={handleLogout} className="md:hidden size-10 rounded-full bg-surface-card flex items-center justify-center hover:bg-white/10 transition-colors">
                            <span className="material-symbols-outlined text-slate-400">logout</span>
                        </button>
                        <button className="size-10 rounded-full bg-surface-card flex items-center justify-center hover:bg-white/10 transition-colors relative">
                            <span className="material-symbols-outlined">notifications</span>
                            <span className="absolute top-2 right-2 size-2.5 bg-primary rounded-full animate-pulse"></span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full pb-24 md:pb-8">

                    {/* Verification Status Banner - shown when donor is not verified */}
                    {donorProfile && !donorProfile.isVerified && (
                        <div className="mb-6 bg-warning/10 border border-warning/30 rounded-xl p-4 flex items-start gap-3">
                            <span className="material-symbols-outlined text-warning text-xl mt-0.5">pending</span>
                            <div className="flex-1">
                                <h4 className="font-bold text-warning">Account Pending Verification</h4>
                                <p className="text-sm text-slate-300 mt-1">
                                    Your donor account is awaiting admin verification. Once verified, you'll be able to respond to blood requests.
                                    This typically takes 1-2 business days.
                                </p>
                            </div>
                            <button 
                                onClick={async () => {
                                    setIsRefreshing(true);
                                    try {
                                        await refreshProfile();
                                    } finally {
                                        setIsRefreshing(false);
                                    }
                                }}
                                disabled={isRefreshing}
                                className="text-warning hover:text-warning/80 transition-colors disabled:opacity-50"
                                title="Check verification status"
                            >
                                <span className={`material-symbols-outlined ${isRefreshing ? 'animate-spin' : ''}`}>
                                    {isRefreshing ? 'progress_activity' : 'refresh'}
                                </span>
                            </button>
                        </div>
                    )}

                    {activeTab === 'home' && (
                        <div className="space-y-6 md:space-y-8 animate-fade-in">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Status Card */}
                                <div className="lg:col-span-2 bg-surface-card border border-primary/20 rounded-2xl p-6 flex items-center justify-between shadow-[0_0_15px_rgba(226,29,72,0.1)]">
                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-wider text-[#c7949f]">Live Donor Status</p>
                                        <div className="flex items-center gap-3 mt-2">
                                            <span className={`text-2xl md:text-3xl font-bold ${isAvailable ? 'text-white' : 'text-slate-500'}`}>
                                                {isAvailable ? 'Available to Donate' : 'Unavailable'}
                                            </span>
                                            {isAvailable && <span className="material-symbols-outlined text-green-500 text-2xl">check_circle</span>}
                                        </div>
                                        <p className="text-sm text-slate-400 mt-2">Your location is visible to nearby hospitals for emergency requests.</p>
                                    </div>
                                    <button
                                        onClick={() => setIsAvailable(!isAvailable)}
                                        className={`w-20 h-10 rounded-full p-1 transition-colors duration-300 shrink-0 ${isAvailable ? 'bg-primary' : 'bg-slate-700'}`}
                                    >
                                        <div className={`size-8 bg-white rounded-full shadow-md transition-transform duration-300 ${isAvailable ? 'translate-x-10' : 'translate-x-0'}`}></div>
                                    </button>
                                </div>

                                {/* Reliability Score */}
                                <div className="bg-surface-card rounded-2xl p-6 border border-white/5 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-slate-400">Reliability Score</p>
                                        <p className="text-3xl font-bold mt-1">{donorStats.reliabilityScore}%</p>
                                        <p className="text-xs text-green-500 mt-1">{donorStats.reliabilityScore >= 90 ? 'Top 5% of Donors' : 'Keep donating!'}</p>
                                    </div>
                                    <div className="relative size-20">
                                        <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                                            <circle cx="50" cy="50" r="45" fill="none" stroke="#2d1b20" strokeWidth="10" />
                                            <circle cx="50" cy="50" r="45" fill="none" stroke="#e21d48" strokeWidth="10" strokeDasharray="283" strokeDashoffset={283 - (donorStats.reliabilityScore / 100) * 283} strokeLinecap="round" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                                <StatCard icon="bloodtype" value={String(donorStats.totalDonations)} label="Donations" />
                                <StatCard icon="favorite" value={String(donorStats.livesSaved)} label="Lives Saved" />
                                <StatCard icon="event_available" value={eligibility.nextDate ? eligibility.nextDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Now'} label="Next Eligible" />
                                <StatCard icon="star" value={donorStats.donorTier} label="Donor Tier" />
                            </div>

                            {/* Location Card */}
                            <div className="bg-surface-card border border-white/5 rounded-2xl p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-bold text-lg flex items-center gap-2">
                                        <span className="material-symbols-outlined text-primary">location_on</span>
                                        Your Location
                                    </h3>
                                    <button
                                        onClick={() => setShowManualLocationForm(true)}
                                        className="text-xs font-bold text-primary hover:underline"
                                    >
                                        Edit
                                    </button>
                                </div>

                                <LocationBadge
                                    location={currentLocation || donorProfile?.geoLocation}
                                    showUpdateTime
                                    onUpdate={handleUpdateLocation}
                                />

                                {!(currentLocation || donorProfile?.geoLocation) && (
                                    <button
                                        onClick={() => setShowLocationPrompt(true)}
                                        className="mt-4 w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium text-primary flex items-center justify-center gap-2 transition-colors"
                                    >
                                        <span className="material-symbols-outlined">my_location</span>
                                        Enable Location for Better Matching
                                    </button>
                                )}
                            </div>

                            {/* Eligibility Section */}
                            <div className="bg-surface-card border border-white/5 rounded-2xl p-6">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-bold text-lg">Donation Eligibility</h3>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${allCriteriaMet ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                                        {allCriteriaMet ? 'Eligible to Donate' : 'Not Eligible'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Time Eligibility */}
                                    <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                                        <div className="flex items-start gap-3">
                                            <div className="size-10 rounded-full bg-surface-card flex items-center justify-center border border-white/10 shrink-0">
                                                <span className="material-symbols-outlined text-primary">calendar_month</span>
                                            </div>
                                            <div className="w-full">
                                                <p className="text-sm font-bold text-slate-400">Last Donation</p>
                                                <p className="font-bold">{lastDonationDate ? lastDonationDate.toLocaleDateString() : 'No donations yet'}</p>

                                                <div className="mt-3">
                                                    {eligibility.isTimeEligible ? (
                                                        <p className="text-success text-sm font-bold flex items-center gap-1">
                                                            <span className="material-symbols-outlined text-sm">check_circle</span>
                                                            Time requirement met
                                                        </p>
                                                    ) : (
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between text-xs font-bold text-warning mb-1">
                                                                <span>{eligibility.daysRemaining} days remaining</span>
                                                                <span>Wait Period</span>
                                                            </div>
                                                            <div className="w-full bg-surface-card h-2 rounded-full overflow-hidden">
                                                                <div
                                                                    className="bg-warning h-full rounded-full transition-all duration-1000"
                                                                    style={{ width: `${Math.min(100, (56 - eligibility.daysRemaining) / 56 * 100)}%` }}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Health Criteria Checklist */}
                                    <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                                        <p className="text-sm font-bold text-slate-400 mb-3">Health & Lifestyle Check</p>
                                        <div className="space-y-2">
                                            <CriterionCheck
                                                label="Weight > 50kg"
                                                checked={healthCriteria.weight}
                                                onChange={() => setHealthCriteria(prev => ({ ...prev, weight: !prev.weight }))}
                                            />
                                            <CriterionCheck
                                                label="Feeling well & healthy"
                                                checked={healthCriteria.health}
                                                onChange={() => setHealthCriteria(prev => ({ ...prev, health: !prev.health }))}
                                            />
                                            <CriterionCheck
                                                label="No recent tattoos (3 mo)"
                                                checked={healthCriteria.tattoo}
                                                onChange={() => setHealthCriteria(prev => ({ ...prev, tattoo: !prev.tattoo }))}
                                            />
                                            <CriterionCheck
                                                label="No travel to malaria zones"
                                                checked={healthCriteria.travel}
                                                onChange={() => setHealthCriteria(prev => ({ ...prev, travel: !prev.travel }))}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Alerts Section - Now using real data from requests */}
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-xl font-bold">Active Alerts</h3>
                                    <button onClick={() => setActiveTab('requests')} className="text-sm font-bold text-primary hover:underline">View All Requests</button>
                                </div>

                                {requestsLoading ? (
                                    <div className="flex items-center justify-center py-8">
                                        <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                                    </div>
                                ) : filteredRequests.length === 0 ? (
                                    <div className="bg-surface-card border border-white/5 rounded-xl p-8 text-center">
                                        <span className="material-symbols-outlined text-4xl text-slate-500 mb-2">check_circle</span>
                                        <p className="text-slate-400">No active blood requests at this time</p>
                                        <p className="text-xs text-slate-500 mt-1">New requests will appear here when patients need blood</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                        {/* Show first 2 requests as alerts */}
                                        {filteredRequests.slice(0, 2).map((req, index) => {
                                            const isCompatible = canDonate(profile.bloodType, req.blood);
                                            const canRespondToReq = isCompatible && allCriteriaMet;
                                            const isCritical = req.urgency === 'Critical';

                                            return (
                                                <div key={req.id} className={`relative overflow-hidden rounded-xl bg-surface-card border p-6 ${isCritical ? 'border-primary animate-pulse-glow' : 'border-white/5'}`}>
                                                    {isCritical && (
                                                        <div className="absolute top-0 left-0 bg-primary text-white text-xs font-bold px-3 py-1 rounded-br-lg uppercase tracking-wider">
                                                            Critical Match
                                                        </div>
                                                    )}
                                                    <div className={`flex items-start gap-4 ${isCritical ? 'mt-2' : ''}`}>
                                                        <div className={`size-14 rounded-xl flex items-center justify-center text-2xl font-bold text-white shadow-lg shrink-0 ${isCritical ? 'bg-primary' : 'bg-white/5 border border-white/10'}`}>
                                                            {req.blood}
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between items-start">
                                                                <h4 className="font-bold text-white text-xl">{req.hospital}</h4>
                                                                <span className={`text-xs font-bold px-2 py-1 rounded ${isCritical ? 'bg-primary/20 text-primary' : 'bg-white/10 text-slate-400'}`}>{req.time}</span>
                                                            </div>
                                                            <div className="flex items-center gap-1 text-slate-400 text-sm mt-1">
                                                                <span className={`material-symbols-outlined text-sm ${isCritical ? 'text-primary' : ''}`}>location_on</span>
                                                                {req.distance} • {req.location}
                                                            </div>
                                                            {isCritical && req.patientName && (
                                                                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                                                                    Urgent need for {req.blood} blood for {req.patientName}.
                                                                </p>
                                                            )}
                                                            <div className="flex gap-3 mt-4">
                                                                <button
                                                                    onClick={() => canRespondToReq && handleRespond(req.id, req.hospital)}
                                                                    disabled={!canRespondToReq}
                                                                    className={`flex-1 font-bold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors active:scale-95 ${canRespondToReq ? 'bg-primary hover:bg-primary-dark text-white' : 'bg-white/5 text-slate-500 cursor-not-allowed'}`}
                                                                >
                                                                    {!isVerified ? 'Pending Verification' : !healthCriteriaMet ? 'Not Eligible' : !eligibility.isTimeEligible ? 'Wait Period' : isCompatible ? 'Respond Now' : 'Incompatible'}
                                                                </button>
                                                                <button
                                                                    onClick={() => setActiveTab('requests')}
                                                                    className="px-4 border border-white/10 rounded-lg hover:bg-white/5"
                                                                >
                                                                    <span className="material-symbols-outlined">navigation</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'requests' && (
                        <div className="animate-fade-in space-y-6">
                            <h2 className="text-2xl font-bold mb-4">Patient Blood Requests</h2>

                            {/* Filters */}
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                <div className="md:col-span-3 relative">
                                    <span className="absolute left-3 top-3.5 text-slate-500 material-symbols-outlined">search</span>
                                    <input
                                        type="text"
                                        placeholder="Search by hospital or location..."
                                        className="w-full bg-surface-card border border-white/10 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-primary text-white"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                                <select
                                    className="bg-surface-card border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary text-white"
                                    value={bloodFilter}
                                    onChange={(e) => setBloodFilter(e.target.value)}
                                >
                                    <option value="All">All Blood Types</option>
                                    <option value="A+">A+</option>
                                    <option value="O+">O+</option>
                                    <option value="B+">B+</option>
                                    <option value="AB+">AB+</option>
                                    <option value="A-">A-</option>
                                    <option value="O-">O-</option>
                                    <option value="B-">B-</option>
                                    <option value="AB-">AB-</option>
                                </select>
                            </div>

                            {/* Loading State */}
                            {requestsLoading && (
                                <div className="flex items-center justify-center py-12">
                                    <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                                </div>
                            )}

                            {/* Request List */}
                            {!requestsLoading && (
                                <div className="space-y-4">
                                    {filteredRequests.map(req => {
                                        const isCompatible = canDonate(profile.bloodType, req.blood);
                                        const canRespondToReq = isCompatible && allCriteriaMet;
                                        return (
                                            <div key={req.id} className="bg-surface-card border border-white/5 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-white/10 transition-colors">
                                                <div className="flex items-start gap-4">
                                                    <div className={`size-14 rounded-xl flex items-center justify-center text-xl font-bold text-white shrink-0 ${req.urgency === 'Critical' ? 'bg-primary shadow-[0_0_15px_rgba(226,29,72,0.4)]' : 'bg-white/10 border border-white/10'}`}>
                                                        {req.blood}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <h4 className="font-bold text-lg">{req.hospital}</h4>
                                                            {req.urgency === 'Critical' && <span className="bg-primary/20 text-primary text-[10px] font-bold uppercase px-2 py-0.5 rounded">Critical</span>}
                                                            {req.urgency === 'High' && <span className="bg-warning/20 text-warning text-[10px] font-bold uppercase px-2 py-0.5 rounded">High</span>}
                                                        </div>
                                                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
                                                            <span className="flex items-center gap-1"><span className="material-symbols-outlined text-sm">location_on</span> {req.location}</span>
                                                            <span className="flex items-center gap-1"><span className="material-symbols-outlined text-sm">near_me</span> {req.distance}</span>
                                                            <span className="flex items-center gap-1"><span className="material-symbols-outlined text-sm">schedule</span> {req.time}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => canRespondToReq && handleRespond(req.id, req.hospital)}
                                                    disabled={!canRespondToReq}
                                                    className={`px-6 py-3 rounded-xl font-bold text-sm transition-colors border border-white/5 ${canRespondToReq ? 'bg-white/10 hover:bg-primary hover:text-white' : 'bg-white/5 text-slate-500 cursor-not-allowed opacity-50'}`}
                                                >
                                                    {!isVerified ? 'Pending Verification' : !isCompatible ? 'Incompatible' : !healthCriteriaMet ? 'Not Eligible' : !eligibility.isTimeEligible ? 'Wait Period' : 'Respond'}
                                                </button>
                                            </div>
                                        );
                                    })}
                                    {filteredRequests.length === 0 && (
                                        <div className="text-center py-12 text-slate-500">
                                            <span className="material-symbols-outlined text-4xl mb-2">inbox</span>
                                            <p className="font-medium">No active blood requests</p>
                                            <p className="text-sm mt-1">New requests will appear here when patients need blood</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'rewards' && (
                        <div className="animate-fade-in space-y-6">
                            <div className="flex items-center justify-between">
                                <h2 className="text-2xl font-bold">Rewards Marketplace</h2>
                                <div className="bg-surface-card px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-warning">stars</span>
                                    <span className="font-bold">{donorStats.points.toLocaleString()} Points</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                {/* Wallet Card - Spans full width on mobile, 1 col on desktop */}
                                <div className="lg:col-span-3 bg-gradient-to-r from-primary to-rose-800 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl">
                                    <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-4 -translate-y-4">
                                        <span className="material-symbols-outlined text-9xl">card_giftcard</span>
                                    </div>
                                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                        <div>
                                            <p className="text-sm font-bold uppercase tracking-widest text-white/80 mb-2">Total Balance</p>
                                            <h1 className="text-6xl font-extrabold">{donorStats.points.toLocaleString()} <span className="text-2xl font-medium opacity-80">pts</span></h1>
                                        </div>

                                        <div className="bg-black/20 rounded-2xl p-6 backdrop-blur-md min-w-[300px]">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2 font-bold">
                                                    <span className="material-symbols-outlined text-warning">military_tech</span>
                                                    <span>{donorStats.donorTier} Tier</span>
                                                </div>
                                                <span className="text-sm font-medium">550 pts to Gold</span>
                                            </div>
                                            <div className="w-full bg-black/20 h-2 rounded-full overflow-hidden">
                                                <div className="bg-warning h-full w-[75%] rounded-full shadow-[0_0_10px_rgba(245,158,11,0.5)]"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Sponsored Challenges Section - NEW FEATURE */}
                                <div className="lg:col-span-3">
                                    <h3 className="font-bold text-xl mb-4 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-success">handshake</span>
                                        Exclusive Partner Offers
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {campaigns.map(camp => (
                                            <div key={camp.id} className={`bg-surface-card rounded-xl p-5 border border-white/5 flex items-center justify-between gap-4 group hover:border-opacity-50 transition-colors ${camp.color.replace('text-', 'hover:border-')}`}>
                                                <div className="flex items-center gap-4">
                                                    <div className="size-16 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                                                        <span className={`material-symbols-outlined text-3xl ${camp.color}`}>{camp.icon}</span>
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${camp.bg.replace('bg-', 'bg-')}/10 ${camp.color}`}>Sponsored by {camp.sponsorName}</span>
                                                        </div>
                                                        <h4 className="font-bold text-lg">{camp.title}</h4>
                                                        <p className="text-sm text-slate-400">{camp.subtitle}</p>
                                                    </div>
                                                </div>
                                                <button className={`${camp.bg} text-white px-4 py-2 rounded-lg text-sm font-bold hover:brightness-110 transition-colors`}>
                                                    View Details
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Filters */}
                                <div className="lg:col-span-3 flex gap-3 overflow-x-auto hide-scrollbar pb-2">
                                    {['All', 'Food & Drink', 'Shopping', 'Wellness', 'Entertainment'].map((cat, i) => (
                                        <button key={cat} className={`px-6 py-2.5 rounded-full text-sm font-bold whitespace-nowrap border transition-all ${i === 0 ? 'bg-white text-background-dark border-white' : 'bg-surface-card text-slate-400 border-white/5 hover:border-white/20 hover:text-white'}`}>
                                            {cat}
                                        </button>
                                    ))}
                                </div>

                                {/* Rewards Grid */}
                                <div className="lg:col-span-2">
                                    <h3 className="font-bold text-xl mb-4 flex items-center gap-2">
                                        <span className="material-symbols-outlined text-primary">local_fire_department</span>
                                        Hot Rewards
                                    </h3>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                        <RewardCard
                                            image="https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&q=80"
                                            title="Starbucks Coffee"
                                            points="450"
                                            logo="local_cafe"
                                        />
                                        <RewardCard
                                            image="https://images.unsplash.com/photo-1481437156560-3205f6a55735?w=400&q=80"
                                            title="$10 Amazon Card"
                                            points="1000"
                                            logo="shopping_bag"
                                        />
                                        <RewardCard
                                            image="https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?w=400&q=80"
                                            title="Healthy Meal Kit"
                                            points="850"
                                            logo="restaurant"
                                        />
                                        <RewardCard
                                            image="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&q=80"
                                            title="Movie Tickets"
                                            points="600"
                                            logo="theaters"
                                        />
                                        <RewardCard
                                            image="https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&q=80"
                                            title="Wellness App"
                                            points="300"
                                            logo="self_improvement"
                                        />
                                        <RewardCard
                                            image="https://images.unsplash.com/photo-1512428559087-560fa5ce7d02?w=400&q=80"
                                            title="Grocery Discount"
                                            points="500"
                                            logo="store"
                                        />
                                    </div>
                                </div>

                                {/* History Sidebar on Desktop */}
                                <div className="lg:col-span-1 space-y-4">
                                    <h3 className="font-bold text-xl mb-4">Recent Activity</h3>
                                    <div className="bg-surface-card rounded-2xl p-5 border border-white/5 space-y-6">
                                        {historyItems.slice(0, 4).map((item) => (
                                            <ActivityItem
                                                key={item.id}
                                                type={item.type}
                                                title={item.title}
                                                date={item.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                points={`${item.type === 'earn' ? '+' : '-'}${item.points}`}
                                            />
                                        ))}
                                        {historyItems.length === 0 && !historyLoading && (
                                            <p className="text-sm text-slate-500 text-center py-4">No activity yet</p>
                                        )}
                                        {historyLoading && (
                                            <div className="flex items-center justify-center py-4">
                                                <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
                                            </div>
                                        )}
                                    </div>
                                    <button onClick={() => setActiveTab('history')} className="w-full py-3 rounded-xl border border-white/10 text-sm font-bold text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                                        View Full History
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'history' && (
                        <div className="animate-fade-in space-y-6">
                            <h2 className="text-2xl font-bold mb-4">Donation & Point History</h2>
                            <div className="bg-surface-card border border-white/5 rounded-2xl overflow-hidden">
                                {historyLoading ? (
                                    <div className="flex items-center justify-center py-12">
                                        <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                                    </div>
                                ) : historyItems.length === 0 ? (
                                    <div className="text-center py-12 text-slate-500">
                                        <span className="material-symbols-outlined text-4xl mb-2">history</span>
                                        <p>No donation history yet</p>
                                        <p className="text-sm mt-1">Your donations will appear here</p>
                                    </div>
                                ) : (
                                    historyItems.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between p-6 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                                            <div className="flex items-center gap-4">
                                                <div className={`size-12 rounded-full flex items-center justify-center ${item.type === 'earn' ? 'bg-success/10 text-success' : 'bg-white/5 text-slate-400'}`}>
                                                    <span className="material-symbols-outlined">{item.type === 'earn' ? 'favorite' : 'redeem'}</span>
                                                </div>
                                                <div>
                                                    <h4 className="font-bold">{item.title}</h4>
                                                    <p className="text-sm text-slate-400">
                                                        {item.location} • {item.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`font-bold text-lg ${item.type === 'earn' ? 'text-success' : 'text-slate-400'}`}>
                                                {item.type === 'earn' ? '+' : '-'}{item.points}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'profile' && (
                        <div className="animate-fade-in max-w-2xl mx-auto space-y-6">
                            <div className="text-center mb-8">
                                <div className="relative inline-block">
                                    <img src="https://picsum.photos/150/150?random=1" alt="Profile" className="size-32 rounded-full border-4 border-surface-card shadow-2xl" />
                                    <button className="absolute bottom-0 right-0 bg-primary p-2 rounded-full text-white border-4 border-surface-card">
                                        <span className="material-symbols-outlined text-lg">edit</span>
                                    </button>
                                </div>
                                <h2 className="text-2xl font-bold mt-4">{profile.name}</h2>
                                <p className="text-slate-400">{profile.bloodType} Donor • {profile.location}</p>
                                {/* Verification Status Badge */}
                                <div className={`inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-full text-sm font-bold ${isVerified ? 'bg-success/20 text-success' : 'bg-warning/20 text-warning'}`}>
                                    <span className="material-symbols-outlined text-base">{isVerified ? 'verified' : 'pending'}</span>
                                    {isVerified ? 'Verified Donor' : 'Pending Verification'}
                                </div>
                            </div>

                            <div className="bg-surface-card border border-white/5 rounded-2xl p-6 space-y-4">
                                <div className="flex justify-between items-center pb-4 border-b border-white/5">
                                    <h3 className="font-bold">Personal Details</h3>
                                    <span className="text-slate-500 text-xs">Profile data synced from account</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Full Name</label>
                                        <p className="font-medium text-lg">{profile.name}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Email</label>
                                        <p className="font-medium text-lg">{profile.email}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Phone</label>
                                        <p className="font-medium text-lg">{profile.phone || 'Not provided'}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Blood Type</label>
                                        <p className="font-medium text-lg text-primary">{profile.bloodType}</p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Account Status</label>
                                        <p className={`font-medium text-lg ${donorProfile?.status === 'Active' ? 'text-success' : donorProfile?.status === 'Pending' ? 'text-warning' : 'text-slate-400'}`}>
                                            {donorProfile?.status || 'Unknown'}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase">Location</label>
                                        <p className="font-medium text-lg">{profile.location || 'Not provided'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'settings' && (
                        <div className="animate-fade-in max-w-2xl mx-auto space-y-6">
                            <h2 className="text-2xl font-bold mb-6">Settings</h2>

                            <div className="bg-surface-card border border-white/5 rounded-2xl overflow-hidden">
                                <div className="p-4 bg-white/5 font-bold text-sm text-slate-300">Notifications</div>
                                <div className="p-6 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-bold">Urgent Alerts</h4>
                                            <p className="text-sm text-slate-400">Receive push notifications for nearby emergencies.</p>
                                        </div>
                                        <div className="w-12 h-6 bg-primary rounded-full relative cursor-pointer"><div className="absolute right-1 top-1 size-4 bg-white rounded-full"></div></div>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-bold">Reward Updates</h4>
                                            <p className="text-sm text-slate-400">Get notified when you earn points or new rewards drop.</p>
                                        </div>
                                        <div className="w-12 h-6 bg-white/10 rounded-full relative cursor-pointer"><div className="absolute left-1 top-1 size-4 bg-white rounded-full"></div></div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-surface-card border border-white/5 rounded-2xl overflow-hidden">
                                <div className="p-4 bg-white/5 font-bold text-sm text-slate-300">Privacy & Security</div>
                                <div className="p-6 space-y-4">
                                    <button className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-lg transition-colors text-left">
                                        <span>Change Password</span>
                                        <span className="material-symbols-outlined text-slate-400">chevron_right</span>
                                    </button>
                                    <button className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-lg transition-colors text-left">
                                        <span>Privacy Policy</span>
                                        <span className="material-symbols-outlined text-slate-400">chevron_right</span>
                                    </button>
                                </div>
                            </div>

                            <button onClick={handleLogout} className="w-full py-4 text-primary font-bold bg-primary/10 rounded-xl hover:bg-primary/20 transition-colors">
                                Log Out
                            </button>
                        </div>
                    )}
                </div>

                {/* Mobile Bottom Nav */}
                <nav className="md:hidden sticky bottom-0 w-full bg-background-dark/95 backdrop-blur border-t border-white/5 pb-6 pt-2 px-6 flex justify-between z-40">
                    <NavButton
                        icon="home"
                        label="Home"
                        active={activeTab === 'home'}
                        onClick={() => setActiveTab('home')}
                    />
                    <NavButton
                        icon="redeem"
                        label="Rewards"
                        active={activeTab === 'rewards'}
                        onClick={() => setActiveTab('rewards')}
                    />
                    <div className="relative -top-6">
                        <button
                            onClick={() => setActiveTab('requests')}
                            className="size-14 bg-primary rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(226,29,72,0.4)] text-white hover:scale-105 transition-transform group"
                        >
                            <span className="material-symbols-outlined text-3xl">search</span>
                        </button>
                    </div>
                    <NavButton
                        icon="person"
                        label="Profile"
                        active={activeTab === 'profile'}
                        onClick={() => setActiveTab('profile')}
                    />
                    <NavButton
                        icon="settings"
                        label="Settings"
                        active={activeTab === 'settings'}
                        onClick={() => setActiveTab('settings')}
                    />
                </nav>
            </div>
        </div>
    );
}

const CriterionCheck = ({ label, checked, onChange }: any) => (
    <button onClick={onChange} className="w-full flex items-center justify-between group py-1">
        <span className={`text-sm ${checked ? 'text-white' : 'text-slate-400'}`}>{label}</span>
        <div className={`size-5 rounded border flex items-center justify-center transition-colors ${checked ? 'bg-success border-success' : 'border-white/20 group-hover:border-white/40'}`}>
            {checked && <span className="material-symbols-outlined text-sm text-black font-bold">check</span>}
        </div>
    </button>
);

const SidebarItem = ({ icon, label, active, onClick }: any) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${active ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
    >
        <span className={`material-symbols-outlined ${active ? 'material-symbols-filled' : ''}`}>{icon}</span>
        <span className="font-bold text-sm">{label}</span>
    </button>
);

const StatCard = ({ icon, value, label }: { icon: string; value: string; label: string }) => (
    <div className="bg-surface-card border border-white/5 rounded-xl p-5 flex flex-col justify-between h-32 hover:border-primary/30 transition-colors">
        <div className="bg-primary/10 w-fit p-2 rounded-lg text-primary">
            <span className="material-symbols-outlined">{icon}</span>
        </div>
        <div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">{label}</p>
        </div>
    </div>
);

const NavButton = ({ icon, label, active, onClick }: { icon: string; label: string; active?: boolean; onClick: () => void }) => (
    <button
        onClick={onClick}
        className={`flex flex-col items-center gap-1 w-16 group transition-colors ${active ? 'text-primary' : 'text-slate-500 hover:text-slate-300'}`}
    >
        <span className={`material-symbols-outlined text-2xl group-active:scale-95 transition-transform ${active ? 'material-symbols-filled' : ''}`}>{icon}</span>
        <span className="text-[10px] font-bold">{label}</span>
    </button>
);

const RewardCard = ({ image, title, points, logo }: any) => (
    <div className="bg-surface-card rounded-xl overflow-hidden border border-white/5 group hover:border-primary/50 transition-colors flex flex-col">
        <div className="aspect-video overflow-hidden relative">
            <div className="absolute top-2 right-2 bg-black/60 backdrop-blur rounded-full p-1.5 z-10">
                <span className="material-symbols-outlined text-white text-xs">{logo}</span>
            </div>
            <img src={image} alt={title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface-card to-transparent opacity-60"></div>
        </div>
        <div className="p-3 flex-1 flex flex-col justify-between">
            <h4 className="font-bold text-sm truncate">{title}</h4>
            <div className="flex items-center justify-between mt-2">
                <span className="text-primary font-extrabold text-xs">{points} pts</span>
                <button className="bg-white/10 hover:bg-primary hover:text-white text-white/60 p-1.5 rounded-lg transition-colors">
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
            </div>
        </div>
    </div>
);

const ActivityItem = ({ type, title, date, points }: any) => (
    <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
            <div className={`size-10 rounded-full flex items-center justify-center ${type === 'earn' ? 'bg-success/10 text-success' : 'bg-white/5 text-slate-400'}`}>
                <span className="material-symbols-outlined text-sm">{type === 'earn' ? 'add' : 'redeem'}</span>
            </div>
            <div>
                <p className="text-sm font-bold">{title}</p>
                <p className="text-xs text-slate-500">{date}</p>
            </div>
        </div>
        <span className={`font-bold text-sm ${type === 'earn' ? 'text-success' : 'text-slate-400'}`}>{points} pts</span>
    </div>
);