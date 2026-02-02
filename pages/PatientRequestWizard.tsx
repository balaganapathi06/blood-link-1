import React, { useState, useEffect } from 'react';
import { useAuth } from '../src/context/AuthContext';
import { getVerifiedDonors } from '../src/services/adminService';
import { getRequestsByRequester, createBloodRequest, cancelRequest, markRequestFulfilled, subscribeToRequesterRequests } from '../src/services/requestService';
import { getUserProfile } from '../src/services/authService';
import { useLocation } from '../src/hooks/useLocation';
import { 
  LocationPermissionPrompt, 
  ManualLocationForm 
} from '../src/components/LocationComponents';
import { Donor, BloodRequest, BloodType, UrgencyLevel, GeoLocation } from '../src/types';

// Interface for display donor
interface DisplayDonor {
  id: string;
  name: string;
  blood: string;
  location: string;
  status: string;
}

export default function PatientRequestWizard({ onBack }: { onBack: () => void }) {
  const { user, patientProfile, logOut, loading: authLoading } = useAuth();
  const [viewMode, setViewMode] = useState<'choice' | 'wizard' | 'search' | 'track'>('choice');
  
  // Location State
  const {
    location: currentLocation,
    isLoading: locationLoading,
    error: locationError,
    permissionStatus,
    requestLocation,
    setManualLocation,
  } = useLocation();

  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [showManualLocationForm, setShowManualLocationForm] = useState(false);
  
  // Wizard State
  const [step, setStep] = useState(1);
  const [bloodType, setBloodType] = useState<BloodType>('A+');
  const [urgency, setUrgency] = useState(2); // 0: Standard, 1: High, 2: Critical
  const [patientName, setPatientName] = useState('');
  const [hospital, setHospital] = useState('');
  const [hospitalAddress, setHospitalAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Search State
  const [searchCity, setSearchCity] = useState('');
  const [searchBloodType, setSearchBloodType] = useState('All');
  
  // Donors from Firestore
  const [donors, setDonors] = useState<DisplayDonor[]>([]);
  const [donorsLoading, setDonorsLoading] = useState(false);
  
  // Track State - Active requests from Firestore
  const [activeRequests, setActiveRequests] = useState<BloodRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const hasActiveRequest = activeRequests.length > 0;

  const urgencyLabels: UrgencyLevel[] = ['Standard', 'High', 'Critical'];

  const nextStep = () => setStep(prev => Math.min(prev + 1, 3));
  const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

  const handleLogout = async () => {
    await logOut();
    onBack();
  };

  // Show location prompt when entering step 2
  useEffect(() => {
    if (step === 2 && !currentLocation && permissionStatus === 'prompt') {
      setShowLocationPrompt(true);
    }
  }, [step, currentLocation, permissionStatus]);

  // Handle location permission allow
  const handleAllowLocation = async () => {
    const loc = await requestLocation();
    if (loc) {
      // Auto-fill hospital address from detected location
      setHospitalAddress(`${loc.city}, ${loc.state}${loc.pincode ? ' ' + loc.pincode : ''}`);
    }
    setShowLocationPrompt(false);
  };

  // Handle manual location submit
  const handleManualLocationSubmit = (city: string, state: string, pincode: string) => {
    setManualLocation(city, state, pincode);
    setHospitalAddress(`${city}, ${state}${pincode ? ' ' + pincode : ''}`);
    setShowManualLocationForm(false);
    setShowLocationPrompt(false);
  };

  // Handle request submission
  const handleSubmitRequest = async () => {
    if (!user?.id) return;
    
    setIsSubmitting(true);
    try {
      // Build geoLocation if available
      const geoLocation: GeoLocation | undefined = currentLocation ? {
        lat: currentLocation.lat,
        lng: currentLocation.lng,
        city: currentLocation.city,
        state: currentLocation.state,
        pincode: currentLocation.pincode,
        address: hospitalAddress,
        updatedAt: new Date(),
      } : undefined;

      await createBloodRequest({
        requesterId: user.id,
        patientName: patientName || user.name || 'Patient',
        bloodType: bloodType,
        urgency: urgencyLabels[urgency],
        hospital: hospital || 'Hospital',
        location: hospitalAddress || currentLocation?.city || 'Unknown',
        address: hospitalAddress,
        notes: notes,
        unitsNeeded: 1,
        geoLocation: geoLocation,
      });
      
      console.log('[PatientRequestWizard] Request created successfully');
      
      // Refresh active requests
      const requests = await getRequestsByRequester(user.id);
      const active = requests.filter(r => r.status === 'Searching' || r.status === 'Accepted');
      setActiveRequests(active);
      
      // Reset wizard and go to track view
      setStep(1);
      setPatientName('');
      setHospital('');
      setHospitalAddress('');
      setNotes('');
      setViewMode('track');
    } catch (err) {
      console.error('[PatientRequestWizard] Failed to create request:', err);
      alert('Failed to submit request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Fetch donors from Firestore with user names
  useEffect(() => {
    const fetchDonors = async () => {
      setDonorsLoading(true);
      try {
        console.log('[PatientRequestWizard] Fetching verified donors...');
        // Use getVerifiedDonors() which queries with isVerified==true
        // This matches Firestore security rules for patients
        const firestoreDonors = await getVerifiedDonors();
        console.log('[PatientRequestWizard] Verified donors from Firestore:', firestoreDonors.length);
        
        if (firestoreDonors.length === 0) {
          console.log('[PatientRequestWizard] No donors found in database');
          setDonors([]);
          setDonorsLoading(false);
          return;
        }
        
        // Fetch user names for each donor
        const displayDonors: DisplayDonor[] = await Promise.all(
          firestoreDonors.map(async (donor) => {
            let donorName = 'Anonymous Donor';
            try {
              const userProfile = await getUserProfile(donor.userId);
              if (userProfile?.name) {
                // Show first name + last initial for privacy
                const nameParts = userProfile.name.split(' ');
                donorName = nameParts[0] + (nameParts[1] ? ' ' + nameParts[1].charAt(0) + '.' : '');
              }
            } catch (e) {
              console.warn('Could not fetch user profile for donor:', donor.id);
            }
            
            return {
              id: donor.id,
              name: donorName,
              blood: donor.bloodType,
              location: donor.location || 'Unknown',
              status: donor.isAvailable ? 'Available' : 'Offline',
            };
          })
        );
        
        setDonors(displayDonors);
        console.log('[PatientRequestWizard] Processed donors:', displayDonors.length);
      } catch (err) {
        console.error('[PatientRequestWizard] Failed to fetch donors:', err);
        setDonors([]);
      } finally {
        setDonorsLoading(false);
      }
    };

    fetchDonors();
  }, []);

  // Subscribe to active requests for this patient (real-time)
  useEffect(() => {
    if (!user?.id) return;
    setRequestsLoading(true);
    
    const unsubscribe = subscribeToRequesterRequests(
      user.id,
      (requests) => {
        // Filter to only active requests (Searching or Accepted)
        const active = requests.filter(r => r.status === 'Searching' || r.status === 'Accepted');
        setActiveRequests(active);
        setRequestsLoading(false);
      },
      (error) => {
        console.error('[PatientRequestWizard] Failed to subscribe to requests:', error);
        setRequestsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.id]);

  const filteredDonors = donors.filter(donor => {
      const matchCity = donor.location.toLowerCase().includes(searchCity.toLowerCase());
      const matchBlood = searchBloodType === 'All' || donor.blood === searchBloodType;
      return matchCity && matchBlood;
  });

  // Auth loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background-dark text-white flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-primary text-5xl animate-spin">progress_activity</span>
          <p className="mt-4 text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  // No user - show error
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

  if (viewMode === 'choice') {
      return (
          <div className="min-h-screen bg-background-dark text-white flex flex-col items-center justify-center p-6 relative">
              <div className="absolute top-6 right-6 flex items-center gap-4">
                 <div className="flex items-center gap-2">
                    <div className="text-right hidden sm:block">
                        <p className="text-xs text-slate-400">Welcome,</p>
                        <p className="font-bold text-sm">{user?.name || 'Patient'}</p>
                    </div>
                    <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center text-primary border border-primary/20">
                        <span className="material-symbols-outlined text-sm">person</span>
                    </div>
                 </div>
                 <button onClick={handleLogout} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors bg-white/5 px-3 py-2 rounded-lg hover:bg-white/10">
                    <span className="font-bold text-xs">Log Out</span>
                    <span className="material-symbols-outlined text-sm">logout</span>
                 </button>
              </div>

              <div className="w-full max-w-6xl mt-12 md:mt-0">
                  <button onClick={onBack} className="md:hidden flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition-colors">
                      <span className="material-symbols-outlined">arrow_back</span>
                      Back
                  </button>
                  <div className="text-center mb-12">
                      <h1 className="text-4xl font-bold mb-4">How can we help?</h1>
                      <p className="text-slate-400">Select an option to proceed with your request</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <button 
                        onClick={() => setViewMode('wizard')}
                        className="group bg-surface-card hover:bg-white/5 border border-white/10 hover:border-primary p-8 rounded-3xl text-left transition-all hover:-translate-y-2 shadow-2xl flex flex-col h-full"
                      >
                          <div className="size-16 rounded-full bg-primary/20 text-primary flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-white transition-colors">
                              <span className="material-symbols-outlined text-4xl">emergency</span>
                          </div>
                          <h3 className="text-2xl font-bold mb-2">Emergency Request</h3>
                          <p className="text-slate-400 leading-relaxed text-sm">Broadcast a request to all nearby donors instantly for urgent situations.</p>
                      </button>

                      <button 
                        onClick={() => setViewMode('search')}
                        className="group bg-surface-card hover:bg-white/5 border border-white/10 hover:border-success p-8 rounded-3xl text-left transition-all hover:-translate-y-2 shadow-2xl flex flex-col h-full"
                      >
                          <div className="size-16 rounded-full bg-success/20 text-success flex items-center justify-center mb-6 group-hover:bg-success group-hover:text-white transition-colors">
                              <span className="material-symbols-outlined text-4xl">person_search</span>
                          </div>
                          <h3 className="text-2xl font-bold mb-2">Find Donors</h3>
                          <p className="text-slate-400 leading-relaxed text-sm">Search the donor directory by blood group and location to contact individuals directly.</p>
                      </button>

                      <button 
                        onClick={() => setViewMode('track')}
                        className={`group bg-surface-card hover:bg-white/5 border p-8 rounded-3xl text-left transition-all hover:-translate-y-2 shadow-2xl flex flex-col h-full relative overflow-hidden ${hasActiveRequest ? 'border-warning shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'border-white/10 hover:border-warning'}`}
                      >
                          {hasActiveRequest && (
                              <div className="absolute top-0 right-0 bg-warning text-black text-xs font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1">
                                  <span className="size-2 bg-black rounded-full animate-pulse"></span>
                                  Active Request
                              </div>
                          )}
                          <div className="size-16 rounded-full bg-warning/20 text-warning flex items-center justify-center mb-6 group-hover:bg-warning group-hover:text-white transition-colors">
                              <span className="material-symbols-outlined text-4xl">history</span>
                          </div>
                          <h3 className="text-2xl font-bold mb-2">Track Requests</h3>
                          <p className="text-slate-400 leading-relaxed text-sm">Monitor the status of your active requests and see when a donor accepts.</p>
                      </button>
                  </div>
              </div>
          </div>
      )
  }

  if (viewMode === 'track') {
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

    return (
        <div className="min-h-screen bg-background-dark text-white p-6">
            <div className="max-w-3xl mx-auto">
                <header className="flex items-center justify-between mb-8">
                    <button onClick={() => setViewMode('choice')} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
                        <span className="material-symbols-outlined">arrow_back</span>
                        Back
                    </button>
                    <h2 className="text-xl font-bold">My Requests</h2>
                </header>

                {/* Loading State */}
                {requestsLoading && (
                    <div className="flex items-center justify-center py-12">
                        <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                    </div>
                )}

                {/* Empty State */}
                {!requestsLoading && activeRequests.length === 0 && (
                    <div className="text-center py-16">
                        <div className="size-20 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                            <span className="material-symbols-outlined text-4xl text-slate-500">inbox</span>
                        </div>
                        <h3 className="text-xl font-bold mb-2">No Active Requests</h3>
                        <p className="text-slate-400 mb-6">You don't have any blood requests yet.</p>
                        <button 
                            onClick={() => setViewMode('wizard')}
                            className="bg-primary hover:bg-primary/90 px-6 py-3 rounded-xl font-bold transition-colors"
                        >
                            Create New Request
                        </button>
                    </div>
                )}

                {/* Request List */}
                {!requestsLoading && activeRequests.length > 0 && (
                    <div className="space-y-6">
                        {activeRequests.map((request) => (
                            <div 
                                key={request.id} 
                                className={`bg-surface-card border rounded-2xl p-6 relative overflow-hidden ${
                                    request.status === 'Accepted' 
                                        ? 'border-success/30' 
                                        : request.urgency === 'Critical'
                                            ? 'border-primary/30'
                                            : 'border-white/10'
                                }`}
                            >
                                {/* Status Badge */}
                                <div className={`absolute top-0 right-0 px-4 py-1 rounded-bl-xl font-bold text-xs uppercase flex items-center gap-2 ${
                                    request.status === 'Accepted' 
                                        ? 'bg-success/10 text-success' 
                                        : 'bg-warning/10 text-warning'
                                }`}>
                                    {request.status === 'Searching' && (
                                        <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                                    )}
                                    {request.status === 'Accepted' && (
                                        <span className="relative flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                                        </span>
                                    )}
                                    {request.status}
                                </div>
                                
                                {/* Request Header */}
                                <div className="flex items-start gap-4 mb-4">
                                    <div className={`size-16 rounded-xl border flex items-center justify-center text-2xl font-bold text-white shrink-0 ${
                                        request.urgency === 'Critical' 
                                            ? 'bg-primary/20 border-primary/30' 
                                            : 'bg-surface-dark border-white/10'
                                    }`}>
                                        {request.bloodType}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold truncate">
                                            {request.urgency === 'Critical' ? 'Critical' : request.urgency} Request
                                        </h3>
                                        <p className="text-slate-400 text-sm truncate">
                                            {request.hospital} • {formatTimeAgo(request.createdAt)}
                                        </p>
                                        <p className="text-slate-500 text-xs mt-1 truncate">
                                            Patient: {request.patientName}
                                        </p>
                                    </div>
                                </div>

                                {/* Request Details */}
                                <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                                    <div className="bg-white/5 rounded-lg p-3">
                                        <p className="text-slate-500 text-xs mb-1">Location</p>
                                        <p className="font-medium truncate">{request.location || 'Not specified'}</p>
                                    </div>
                                    <div className="bg-white/5 rounded-lg p-3">
                                        <p className="text-slate-500 text-xs mb-1">Donors Notified</p>
                                        <p className="font-medium">{request.donorsNotified} donors</p>
                                    </div>
                                </div>

                                {/* Progress Bar for Searching */}
                                {request.status === 'Searching' && (
                                    <div className="mb-4">
                                        <div className="w-full bg-surface-dark rounded-full h-1.5 overflow-hidden">
                                            <div className="bg-warning h-full w-1/3 rounded-full animate-pulse"></div>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-2">
                                            Broadcasting to {request.donorsNotified} donors in your area...
                                        </p>
                                    </div>
                                )}

                                {/* Accepted Donor Info */}
                                {request.status === 'Accepted' && request.acceptedDonorId && (
                                    <div className="bg-success/5 border border-success/10 rounded-xl p-4 mb-4">
                                        <h4 className="font-bold text-success mb-2 flex items-center gap-2 text-sm">
                                            <span className="material-symbols-outlined text-lg">handshake</span>
                                            Donor Found!
                                        </h4>
                                        <p className="text-sm text-slate-400">
                                            A donor has accepted your request and is on their way.
                                        </p>
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="flex gap-3">
                                    {request.status === 'Searching' && (
                                        <button 
                                            onClick={async () => {
                                                if (confirm('Are you sure you want to cancel this request?')) {
                                                    try {
                                                        await cancelRequest(request.id);
                                                        // Refresh requests
                                                        const requests = await getRequestsByRequester(user?.id || '');
                                                        const active = requests.filter(r => r.status === 'Searching' || r.status === 'Accepted');
                                                        setActiveRequests(active);
                                                    } catch (err) {
                                                        console.error('Failed to cancel request:', err);
                                                    }
                                                }
                                            }}
                                            className="text-red-400 text-sm font-bold hover:underline"
                                        >
                                            Cancel Request
                                        </button>
                                    )}
                                    {request.status === 'Accepted' && (
                                        <button 
                                            onClick={async () => {
                                                if (confirm('Mark this request as completed?')) {
                                                    try {
                                                        await markRequestFulfilled(request.id);
                                                        // Refresh requests
                                                        const requests = await getRequestsByRequester(user?.id || '');
                                                        const active = requests.filter(r => r.status === 'Searching' || r.status === 'Accepted');
                                                        setActiveRequests(active);
                                                    } catch (err) {
                                                        console.error('Failed to complete request:', err);
                                                    }
                                                }
                                            }}
                                            className="flex-1 bg-success/20 hover:bg-success/30 text-success py-3 rounded-xl font-bold text-sm transition-colors"
                                        >
                                            Mark as Completed
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
  }

  if (viewMode === 'search') {
      return (
          <div className="min-h-screen bg-background-dark text-white p-6">
              <div className="max-w-5xl mx-auto">
                  <header className="flex items-center justify-between mb-8">
                      <button onClick={() => setViewMode('choice')} className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors">
                          <span className="material-symbols-outlined">arrow_back</span>
                          Back
                      </button>
                      <h2 className="text-xl font-bold">Donor Directory</h2>
                  </header>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                      <div className="md:col-span-2 relative">
                          <span className="absolute left-3 top-3.5 text-slate-500 material-symbols-outlined">search</span>
                          <input 
                            type="text" 
                            placeholder="Filter by City (e.g. New York)" 
                            className="w-full bg-surface-card border border-white/10 rounded-xl py-3 pl-10 pr-4 outline-none focus:border-primary"
                            value={searchCity}
                            onChange={(e) => setSearchCity(e.target.value)}
                          />
                      </div>
                      <select 
                        className="bg-surface-card border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-primary"
                        value={searchBloodType}
                        onChange={(e) => setSearchBloodType(e.target.value)}
                      >
                          <option value="All">All Blood Types</option>
                          <option value="A+">A+</option>
                          <option value="A-">A-</option>
                          <option value="O+">O+</option>
                          <option value="O-">O-</option>
                          <option value="B+">B+</option>
                          <option value="B-">B-</option>
                          <option value="AB+">AB+</option>
                          <option value="AB-">AB-</option>
                      </select>
                      <button className="bg-primary hover:bg-primary-dark rounded-xl font-bold transition-colors">Search</button>
                  </div>

                  {/* Loading State */}
                  {donorsLoading && (
                      <div className="flex items-center justify-center py-12">
                          <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                      </div>
                  )}

                  {/* Empty State */}
                  {!donorsLoading && filteredDonors.length === 0 && (
                      <div className="text-center py-12 text-slate-500">
                          <span className="material-symbols-outlined text-4xl mb-2">person_search</span>
                          <p className="font-medium">No donors found</p>
                          <p className="text-sm mt-1">Try adjusting your search filters</p>
                      </div>
                  )}

                  {/* Donor Grid */}
                  {!donorsLoading && filteredDonors.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {filteredDonors.map(donor => (
                              <div key={donor.id} className="bg-surface-card border border-white/5 rounded-xl p-6 flex flex-col gap-4">
                                  <div className="flex justify-between items-start">
                                      <div className="flex items-center gap-4">
                                          <div className="size-12 rounded-full bg-white/5 flex items-center justify-center font-bold text-lg">
                                              {donor.name.charAt(0).toUpperCase()}
                                          </div>
                                          <div>
                                              <h4 className="font-bold">{donor.blood} Donor</h4>
                                              <p className="text-sm text-slate-400">{donor.location}</p>
                                          </div>
                                      </div>
                                      <span className="px-2 py-1 bg-white/5 rounded text-primary font-bold text-xs">{donor.blood}</span>
                                  </div>
                                  <div className="h-px bg-white/5 w-full"></div>
                                  <div className="flex items-center justify-between">
                                      <span className={`text-xs font-bold flex items-center gap-1 ${donor.status === 'Available' ? 'text-success' : 'text-slate-500'}`}>
                                          <span className="size-2 rounded-full bg-current"></span>
                                          {donor.status}
                                      </span>
                                      <button className="text-sm font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition-colors">
                                          Contact
                                      </button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
              </div>
          </div>
      )
  }

  return (
    <div className="min-h-screen bg-background-dark text-white font-display flex flex-col items-center md:justify-center md:p-6">
      
      <div className="w-full md:max-w-3xl bg-background-dark md:bg-surface-dark md:border md:border-white/5 md:rounded-3xl md:shadow-2xl md:overflow-hidden flex flex-col h-screen md:h-auto md:min-h-[600px] relative">
          
          {/* Header */}
          <div className="sticky top-0 z-30 bg-background-dark/95 md:bg-surface-dark/95 backdrop-blur-md border-b border-white/5 px-6 py-4 flex items-center justify-between">
            <button onClick={step === 1 ? () => setViewMode('choice') : prevStep} className="size-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <h2 className="text-lg font-bold">Emergency Request</h2>
            <div className="size-10"></div>
          </div>

          {/* Progress Bar */}
          <div className="px-8 py-8">
            <div className="relative flex items-center justify-between">
              <div className="absolute top-1/2 left-0 w-full h-1 bg-white/10 rounded-full -z-0"></div>
              <div 
                className="absolute top-1/2 left-0 h-1 bg-primary rounded-full -z-0 transition-all duration-500"
                style={{ width: `${((step - 1) / 2) * 100}%` }}
              ></div>
              
              {[1, 2, 3].map((s) => (
                 <div key={s} className="relative z-10 flex flex-col items-center gap-2">
                    <div className={`size-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                        s <= step ? 'bg-primary shadow-[0_0_15px_rgba(226,29,72,0.4)] text-white' : 'bg-surface-dark border-2 border-white/10 text-white/40'
                    }`}>
                        {s < step ? <span className="material-symbols-outlined text-sm font-bold">check</span> : <span className="text-sm font-bold">{s}</span>}
                    </div>
                    <span className={`text-xs uppercase font-bold tracking-wider ${s <= step ? 'text-white' : 'text-white/40'}`}>
                        {s === 1 ? 'Details' : s === 2 ? 'Location' : 'Review'}
                    </span>
                 </div>
              ))}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto pb-32 md:pb-24 px-6 md:px-10">
            {step === 1 && (
                <div className="animate-fade-in space-y-8">
                     
                     {/* Patient Name Input */}
                     <div>
                        <div className="flex items-center gap-2 mb-4">
                            <span className="material-symbols-outlined text-primary material-symbols-filled">person</span>
                            <h3 className="text-xl font-bold">Patient Details</h3>
                        </div>
                        <label className="block text-sm font-medium text-white/70 mb-2">Patient Full Name</label>
                        <input
                            type="text"
                            value={patientName}
                            onChange={(e) => setPatientName(e.target.value)}
                            className="w-full bg-surface-card border border-white/10 rounded-xl p-4 text-lg font-bold text-white placeholder:text-white/20 focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                            placeholder="e.g. John Doe"
                        />
                     </div>

                     <div className="h-px bg-white/5"></div>

                     {/* Blood Type Section */}
                     <div>
                        <div className="flex items-center gap-2 mb-4">
                            <span className="material-symbols-outlined text-primary material-symbols-filled">bloodtype</span>
                            <h3 className="text-xl font-bold">Blood Type Needed</h3>
                        </div>
                        <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                            {(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as BloodType[]).map((type) => (
                                <button 
                                    key={type}
                                    onClick={() => setBloodType(type)}
                                    className={`h-14 rounded-xl font-bold text-lg transition-all ${
                                        bloodType === type 
                                        ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-105' 
                                        : 'bg-surface-card border border-white/5 text-white/70 hover:bg-white/5'
                                    }`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                     </div>

                     <div className="h-px bg-white/5"></div>

                     {/* Urgency Section */}
                     <div>
                        <div className="flex items-center justify-between mb-6">
                             <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">medical_services</span>
                                <h3 className="text-xl font-bold">Urgency Level</h3>
                             </div>
                             <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${
                                 urgency === 2 ? 'bg-primary/20 text-primary border-primary/20' : 'bg-white/10 text-white/70 border-white/10'
                             }`}>
                                 {urgencyLabels[urgency]}
                             </span>
                        </div>

                        <div className="bg-surface-card rounded-2xl p-6 border border-white/5">
                            <input 
                                type="range" 
                                min="0" 
                                max="2" 
                                step="1"
                                value={urgency}
                                onChange={(e) => setUrgency(parseInt(e.target.value))}
                                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                            <div className="flex justify-between mt-4 text-xs font-medium text-white/40">
                                <span className={urgency === 0 ? 'text-white' : ''}>Standard</span>
                                <span className={urgency === 1 ? 'text-white' : ''}>High</span>
                                <span className={urgency === 2 ? 'text-primary' : ''}>Critical</span>
                            </div>
                             <p className="text-xs text-white/50 mt-4 leading-relaxed">
                                {urgency === 2 
                                    ? "This will alert all donors within a 10km radius immediately."
                                    : "Standard priority request. Donors will be notified based on regular cycles."}
                            </p>
                        </div>
                     </div>
                </div>
            )}

            {step === 2 && (
                <div className="animate-fade-in space-y-6">
                     <div className="flex items-center gap-2 mb-2">
                        <span className="material-symbols-outlined text-primary material-symbols-filled">location_on</span>
                        <h3 className="text-xl font-bold">Location Details</h3>
                     </div>

                     {/* Location Detection Section */}
                     <div className="bg-surface-card rounded-2xl p-6 border border-white/5 space-y-4">
                        <div className="flex items-center justify-between">
                           <p className="text-sm font-medium text-white/70">Current Location</p>
                           {currentLocation ? (
                              <span className="text-xs text-success flex items-center gap-1">
                                 <span className="size-2 rounded-full bg-success"></span>
                                 Detected
                              </span>
                           ) : (
                              <span className="text-xs text-slate-500">Not set</span>
                           )}
                        </div>

                        {/* Location Display */}
                        {currentLocation ? (
                           <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl">
                              <div className="size-12 rounded-full bg-primary/20 flex items-center justify-center">
                                 <span className="material-symbols-outlined text-primary">location_on</span>
                              </div>
                              <div className="flex-1">
                                 <p className="font-bold text-white">{currentLocation.city}, {currentLocation.state}</p>
                                 <p className="text-xs text-slate-400">{currentLocation.pincode || 'Location detected'}</p>
                              </div>
                              <button 
                                 onClick={() => requestLocation()}
                                 disabled={locationLoading}
                                 className="text-primary hover:text-primary/80"
                              >
                                 <span className="material-symbols-outlined">refresh</span>
                              </button>
                           </div>
                        ) : (
                           <div className="flex flex-col sm:flex-row gap-3">
                              <button 
                                 onClick={handleAllowLocation}
                                 disabled={locationLoading}
                                 className="flex-1 py-3 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                              >
                                 {locationLoading ? (
                                    <>
                                       <span className="material-symbols-outlined animate-spin">progress_activity</span>
                                       Detecting...
                                    </>
                                 ) : (
                                    <>
                                       <span className="material-symbols-outlined">my_location</span>
                                       Detect My Location
                                    </>
                                 )}
                              </button>
                              <button 
                                 onClick={() => setShowManualLocationForm(true)}
                                 className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
                              >
                                 <span className="material-symbols-outlined">edit_location</span>
                                 Enter Manually
                              </button>
                           </div>
                        )}

                        {locationError && (
                           <p className="text-xs text-primary">{locationError}</p>
                        )}
                     </div>

                     {/* Hospital Name Input */}
                     <div>
                        <label className="block text-sm font-medium text-white/70 mb-2">Hospital / Blood Center Name *</label>
                        <input
                           type="text"
                           value={hospital}
                           onChange={(e) => setHospital(e.target.value)}
                           className="w-full bg-surface-card border border-white/10 rounded-xl p-4 text-white placeholder:text-white/30 focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                           placeholder="e.g. City General Hospital"
                        />
                     </div>

                     {/* Hospital Address Input */}
                     <div>
                        <label className="block text-sm font-medium text-white/70 mb-2">Full Address *</label>
                        <input
                           type="text"
                           value={hospitalAddress}
                           onChange={(e) => setHospitalAddress(e.target.value)}
                           className="w-full bg-surface-card border border-white/10 rounded-xl p-4 text-white placeholder:text-white/30 focus:ring-1 focus:ring-primary focus:border-primary outline-none"
                           placeholder="e.g. 123 Main St, New York, NY 10001"
                        />
                        {currentLocation && !hospitalAddress && (
                           <button 
                              onClick={() => setHospitalAddress(`${currentLocation.city}, ${currentLocation.state}${currentLocation.pincode ? ' ' + currentLocation.pincode : ''}`)}
                              className="text-xs text-primary mt-2 hover:underline"
                           >
                              Use detected location
                           </button>
                        )}
                     </div>
                     
                     {/* Map Preview */}
                     {(currentLocation || hospitalAddress) && (
                        <div className="relative w-full aspect-video md:aspect-[21/9] rounded-2xl overflow-hidden shadow-lg border border-white/10 group">
                           <div className="absolute inset-0 bg-slate-800 bg-[url('https://picsum.photos/600/400?grayscale')] bg-cover bg-center opacity-60"></div>
                           
                           {/* Map Pin Animation */}
                           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                               <div className="absolute inset-0 bg-primary/30 rounded-full animate-ping"></div>
                               <div className="relative size-4 bg-primary rounded-full border-2 border-white shadow-[0_0_20px_rgba(226,29,72,0.8)]"></div>
                               <div className="absolute top-full left-1/2 -translate-x-1/2 w-0.5 h-6 bg-primary"></div>
                           </div>

                           <div className="absolute bottom-3 left-3 right-3 md:left-auto md:right-3 md:w-64 bg-surface-dark/95 backdrop-blur-md p-3 rounded-xl border border-white/10 flex items-center gap-3 shadow-lg">
                               <div className="size-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                                   <span className="material-symbols-outlined text-primary">my_location</span>
                               </div>
                               <div className="flex-1 min-w-0">
                                   <p className="text-sm font-bold text-white truncate">{hospital || 'Hospital'}</p>
                                   <p className="text-xs text-white/50 truncate">{hospitalAddress || `${currentLocation?.city}, ${currentLocation?.state}`}</p>
                               </div>
                           </div>
                        </div>
                     )}

                     {/* Notes for Donor */}
                     <div>
                        <label className="block text-sm font-medium text-white/70 mb-2">Notes for donor (Optional)</label>
                        <textarea 
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full bg-surface-card border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-white/20 focus:ring-1 focus:ring-primary focus:border-primary outline-none resize-none h-32" 
                            placeholder="Room number, specific entrance, etc..."
                        ></textarea>
                     </div>
                </div>
            )}

            {step === 3 && (
                 <div className="animate-fade-in space-y-6">
                    <div className="bg-surface-card rounded-2xl p-8 border border-white/5 text-center">
                        <div className="size-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                            <span className="material-symbols-outlined text-4xl text-primary">fact_check</span>
                        </div>
                        <h3 className="text-2xl font-bold mb-2">Review Request</h3>
                        <p className="text-sm text-white/50">Please verify the details below.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ReviewItem icon="person" label="Patient" value={patientName || user?.name || 'Patient'} />
                        <ReviewItem icon="bloodtype" label="Blood Type" value={bloodType} />
                        <ReviewItem icon="medical_services" label="Urgency" value={urgencyLabels[urgency]} highlight={urgency === 2} />
                        <ReviewItem icon="local_hospital" label="Hospital" value={hospital || 'Not specified'} />
                        <ReviewItem icon="location_on" label="Address" value={hospitalAddress || currentLocation?.city || 'Not specified'} subValue={currentLocation ? `${currentLocation.city}, ${currentLocation.state}` : ''} />
                    </div>

                    <div className="bg-primary/10 border border-primary/20 rounded-xl p-5 flex gap-3">
                        <span className="material-symbols-outlined text-primary">info</span>
                        <p className="text-sm text-white/70 leading-relaxed">
                            By submitting this request, you confirm that this is a valid medical emergency. Misuse of the platform may result in account suspension.
                        </p>
                    </div>
                 </div>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="absolute bottom-0 w-full bg-surface-dark/90 backdrop-blur-xl border-t border-white/10 p-5 md:p-6 z-40 md:rounded-b-3xl">
             <div className="flex flex-col gap-3">
                <button 
                    onClick={step === 3 ? handleSubmitRequest : nextStep}
                    disabled={isSubmitting}
                    className="w-full h-14 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold text-lg shadow-[0_0_25px_rgba(226,29,72,0.4)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                >
                    {isSubmitting ? (
                        <>
                            <span className="material-symbols-outlined animate-spin">progress_activity</span>
                            <span>Submitting...</span>
                        </>
                    ) : (
                        <>
                            <span>{step === 3 ? 'Submit Request' : 'Continue'}</span>
                            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">arrow_forward</span>
                        </>
                    )}
                </button>
                {step === 1 && (
                     <button onClick={() => setViewMode('choice')} className="text-xs text-white/40 hover:text-white/60 transition-colors py-1">
                        Cancel Request
                    </button>
                )}
             </div>
          </div>
      </div>

      {/* Location Permission Prompt Modal */}
      {showLocationPrompt && (
        <LocationPermissionPrompt
          role="patient"
          onAllow={handleAllowLocation}
          onSkip={() => {
            setShowLocationPrompt(false);
            setShowManualLocationForm(true);
          }}
          isLoading={locationLoading}
        />
      )}

      {/* Manual Location Form Modal */}
      {showManualLocationForm && (
        <ManualLocationForm
          onSubmit={handleManualLocationSubmit}
          onCancel={() => setShowManualLocationForm(false)}
          isLoading={false}
        />
      )}
    </div>
  );
}

const ReviewItem = ({ icon, label, value, subValue, highlight }: { icon: string; label: string; value: string; subValue?: string; highlight?: boolean }) => (
    <div className="flex items-center justify-between md:justify-start md:gap-4 p-4 bg-surface-card rounded-xl border border-white/5">
        <div className="size-12 rounded-full bg-white/5 flex items-center justify-center text-slate-400 shrink-0">
            <span className="material-symbols-outlined text-xl">{icon}</span>
        </div>
        <div className="flex-1 text-right md:text-left">
            <p className="text-xs text-white/40 font-medium uppercase tracking-wide">{label}</p>
            <p className={`font-bold ${highlight ? 'text-primary' : 'text-white'}`}>{value}</p>
            {subValue && <p className="text-xs text-white/50 truncate">{subValue}</p>}
        </div>
    </div>
);