import React, { useState, useEffect } from 'react';
import { AdminCleanupPanel } from '../src/components/AdminCleanupPanel';
import { useAuth } from '../src/context/AuthContext';
import { 
  getDashboardStats,
  DashboardStats,
  getAllDonorsWithUserInfo,
  DonorWithUser,
  getAllRequestsWithHistory,
  RequestWithPatient,
  getAllSponsors,
  verifyDonor,
  rejectDonor,
  removeDonor,
  rejectRequest,
  subscribeToCriticalRequests,
  subscribeToPendingDonors,
} from '../src/services/adminService';
import { BloodRequest, Donor, Sponsor, BloodType } from '../src/types';

export default function AdminCommandCenter({ onBack }: { onBack: () => void }) {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Real Firestore State
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [donors, setDonors] = useState<DonorWithUser[]>([]);
  const [pendingDonors, setPendingDonors] = useState<DonorWithUser[]>([]);
  const [requests, setRequests] = useState<RequestWithPatient[]>([]);
  const [criticalRequests, setCriticalRequests] = useState<BloodRequest[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch initial data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsData, donorsData, requestsData, sponsorsData] = await Promise.all([
          getDashboardStats(),
          getAllDonorsWithUserInfo(),
          getAllRequestsWithHistory(),
          getAllSponsors(),
        ]);
        
        setStats(statsData);
        setDonors(donorsData);
        setPendingDonors(donorsData.filter(d => d.status === 'Pending'));
        setRequests(requestsData);
        setCriticalRequests(requestsData.filter(r => r.urgency === 'Critical' && r.status === 'Searching'));
        setSponsors(sponsorsData);
      } catch (err: any) {
        console.error('[AdminCommandCenter] Failed to load data:', err);
        setError(err?.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Set up real-time listeners with error handling
    let unsubCritical: (() => void) | undefined;
    let unsubPending: (() => void) | undefined;
    
    try {
      unsubCritical = subscribeToCriticalRequests((reqs) => {
        setCriticalRequests(reqs.filter(r => r.urgency === 'Critical'));
      });
    } catch (err) {
      console.error('[AdminCommandCenter] Failed to subscribe to critical requests:', err);
    }

    try {
      unsubPending = subscribeToPendingDonors((donors) => {
        setPendingDonors(donors as DonorWithUser[]);
      });
    } catch (err) {
      console.error('[AdminCommandCenter] Failed to subscribe to pending donors:', err);
    }

    return () => {
      unsubCritical?.();
      unsubPending?.();
    };
  }, []);

  // Admin Actions with Firestore
  const handleVerifyDonor = async (donorId: string) => {
    if (!user) return;
    setActionLoading(donorId);
    try {
      await verifyDonor(donorId, user.id, user.email);
      // Update local state
      setDonors(prev => prev.map(d => 
        d.id === donorId ? { ...d, status: 'Active', isVerified: true } : d
      ));
      setPendingDonors(prev => prev.filter(d => d.id !== donorId));
      // Refresh stats
      const newStats = await getDashboardStats();
      setStats(newStats);
    } catch (err) {
      console.error('Failed to verify donor:', err);
      alert('Failed to verify donor. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectDonor = async (donorId: string) => {
    if (!user) return;
    setActionLoading(donorId);
    try {
      await rejectDonor(donorId, user.id, user.email, 'Rejected during verification');
      // Update local state
      setPendingDonors(prev => prev.filter(d => d.id !== donorId));
      setDonors(prev => prev.map(d => 
        d.id === donorId ? { ...d, status: 'Inactive', isVerified: false } : d
      ));
      // Refresh stats
      const newStats = await getDashboardStats();
      setStats(newStats);
    } catch (err) {
      console.error('Failed to reject donor:', err);
      alert('Failed to reject donor. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemoveDonor = async (donorId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to remove this donor?')) return;
    
    setActionLoading(donorId);
    try {
      await removeDonor(donorId, user.id, user.email, 'Removed by admin');
      // Update local state
      setDonors(prev => prev.filter(d => d.id !== donorId));
      // Refresh stats
      const newStats = await getDashboardStats();
      setStats(newStats);
    } catch (err) {
      console.error('Failed to remove donor:', err);
      alert('Failed to remove donor. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!user) return;
    if (!confirm('Are you sure you want to reject this request?')) return;
    
    setActionLoading(requestId);
    try {
      await rejectRequest(requestId, user.id, user.email, 'Rejected by admin');
      // Update local state
      setCriticalRequests(prev => prev.filter(r => r.id !== requestId));
      setRequests(prev => prev.map(r => 
        r.id === requestId ? { ...r, status: 'Cancelled' } : r
      ));
      // Refresh stats
      const newStats = await getDashboardStats();
      setStats(newStats);
    } catch (err) {
      console.error('Failed to reject request:', err);
      alert('Failed to reject request. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  // Refresh data
  const handleRefresh = async () => {
    setLoading(true);
    try {
      const [statsData, donorsData, requestsData, sponsorsData] = await Promise.all([
        getDashboardStats(),
        getAllDonorsWithUserInfo(),
        getAllRequestsWithHistory(),
        getAllSponsors(),
      ]);
      
      setStats(statsData);
      setDonors(donorsData);
      setPendingDonors(donorsData.filter(d => d.status === 'Pending'));
      setRequests(requestsData);
      setCriticalRequests(requestsData.filter(r => r.urgency === 'Critical' && r.status === 'Searching'));
      setSponsors(sponsorsData);
    } catch (err) {
      console.error('[AdminCommandCenter] Failed to refresh:', err);
    } finally {
      setLoading(false);
    }
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Auth loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background-dark text-white flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-primary text-5xl animate-spin">progress_activity</span>
          <p className="mt-4 text-slate-400">Loading admin dashboard...</p>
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

  // Error state
  if (error && !loading) {
    return (
      <div className="min-h-screen bg-background-dark text-white flex items-center justify-center">
        <div className="text-center max-w-md">
          <span className="material-symbols-outlined text-primary text-5xl">error</span>
          <p className="mt-4 text-white font-bold">Failed to load dashboard</p>
          <p className="mt-2 text-slate-400 text-sm">{error}</p>
          <div className="flex gap-4 justify-center mt-6">
            <button onClick={handleRefresh} className="bg-primary px-6 py-2 rounded-lg font-bold">
              Try Again
            </button>
            <button onClick={onBack} className="bg-white/10 px-6 py-2 rounded-lg font-bold">
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-dark text-white font-display flex flex-col md:flex-row md:overflow-hidden">
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-20 lg:w-64 flex-col bg-surface-card border-r border-white/5 h-screen sticky top-0 transition-all">
         <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-white/5">
             <span className="material-symbols-outlined text-primary text-3xl">admin_panel_settings</span>
             <span className="hidden lg:block ml-3 font-bold text-lg uppercase tracking-wide">Command</span>
         </div>
         <nav className="flex-1 py-6 space-y-2 px-2">
             <SidebarIcon icon="dashboard" label="Overview" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
             <SidebarIcon icon="receipt_long" label="Patient History" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
             <SidebarIcon icon="volunteer_activism" label="Manage Donors" active={activeTab === 'donors'} onClick={() => setActiveTab('donors')} />
             <SidebarIcon icon="handshake" label="Sponsors" active={activeTab === 'sponsors'} onClick={() => setActiveTab('sponsors')} />
             <SidebarIcon icon="analytics" label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
             <SidebarIcon icon="database" label="Database" active={activeTab === 'database'} onClick={() => setActiveTab('database')} />
         </nav>
         <div className="p-4">
             <button onClick={onBack} className="flex items-center justify-center lg:justify-start gap-3 w-full p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5">
                 <span className="material-symbols-outlined">logout</span>
                 <span className="hidden lg:block text-sm font-bold">Exit</span>
             </button>
         </div>
      </aside>

      <div className="flex-1 flex flex-col h-screen overflow-hidden">
          {/* Header */}
          <header className="shrink-0 bg-background-dark/95 backdrop-blur-md border-b border-white/5 flex items-center justify-between p-4 md:px-8">
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="md:hidden text-white hover:text-primary transition-colors">
                    <span className="material-symbols-outlined">arrow_back</span>
                </button>
                <div>
                    <h2 className="text-xl font-bold tracking-tight">Dashboard</h2>
                    <p className="text-xs text-slate-400">Real-time blood donation network overview</p>
                </div>
            </div>
            
            <div className="flex items-center gap-4">
                <button 
                  onClick={handleRefresh}
                  disabled={loading}
                  className="flex items-center gap-2 bg-surface-card border border-white/10 hover:bg-white/5 px-4 py-2 rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
                >
                    <span className={`material-symbols-outlined text-sm ${loading ? 'animate-spin' : ''}`}>
                      {loading ? 'progress_activity' : 'refresh'}
                    </span>
                    {loading ? 'Loading...' : 'Refresh'}
                </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
            
            {activeTab === 'overview' && (
                <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
                    
                    {/* Top Metrics Row - Real Data */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <OverviewMetric 
                            icon="groups" 
                            label="Total Donors" 
                            value={stats?.totalDonors.toString() || '0'} 
                            subLabel={`${stats?.onlineDonors || 0} online`} 
                            color="text-success"
                            iconBg="bg-surface-card"
                            loading={loading}
                        />
                        <OverviewMetric 
                            icon="pulse_alert" 
                            label="Active Requests" 
                            value={stats?.activeRequests.toString() || '0'} 
                            color="text-blue-500"
                            iconBg="bg-surface-card"
                            loading={loading}
                        />
                         <OverviewMetric 
                            icon="warning" 
                            label="Critical" 
                            value={stats?.criticalRequests.toString() || '0'} 
                            subLabel="urgent"
                            subLabelColor="text-primary"
                            color="text-primary"
                            iconBg="bg-surface-card"
                            loading={loading}
                        />
                         <OverviewMetric 
                            icon="pending_actions" 
                            label="Pending Verification" 
                            value={stats?.pendingDonors.toString() || '0'} 
                            color="text-warning"
                            iconBg="bg-surface-card"
                            loading={loading}
                        />
                    </div>

                    {/* Middle Section: Blood Type Grid & Urgency */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Donors by Blood Type - Real Data */}
                        <div className="bg-surface-card rounded-2xl p-6 border border-white/5">
                            <div className="flex items-center gap-2 mb-6">
                                <span className="material-symbols-outlined text-primary">bolt</span>
                                <h3 className="font-bold text-lg">Donors by Blood Type</h3>
                            </div>
                            <div className="grid grid-cols-4 gap-3">
                                {(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as BloodType[]).map(type => (
                                    <BloodTypeCard 
                                        key={type} 
                                        type={type} 
                                        count={stats?.bloodTypeStats[type]?.donors || 0} 
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Requests by Urgency - Real Data */}
                        <div className="bg-surface-card rounded-2xl p-6 border border-white/5">
                            <div className="flex items-center gap-2 mb-6">
                                <span className="material-symbols-outlined text-blue-500">show_chart</span>
                                <h3 className="font-bold text-lg">Requests by Urgency</h3>
                            </div>
                            <div className="space-y-6">
                                <UrgencyRow 
                                    label="CRITICAL" 
                                    count={stats?.criticalRequests || 0} 
                                    color="bg-primary" 
                                    trackColor="bg-primary/20" 
                                    textColor="text-primary" 
                                    total={stats?.activeRequests || 1}
                                />
                                <UrgencyRow 
                                    label="HIGH" 
                                    count={stats?.highRequests || 0} 
                                    color="bg-warning" 
                                    trackColor="bg-warning/20" 
                                    textColor="text-warning" 
                                    total={stats?.activeRequests || 1}
                                />
                                <UrgencyRow 
                                    label="STANDARD" 
                                    count={stats?.mediumRequests || 0} 
                                    color="bg-yellow-400" 
                                    trackColor="bg-yellow-400/20" 
                                    textColor="text-yellow-400" 
                                    total={stats?.activeRequests || 1}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Critical Requests List - Real Data */}
                    <div className="bg-surface-card rounded-2xl border border-white/5 p-6">
                        <div className="flex items-center gap-2 mb-4">
                             <span className="material-symbols-outlined text-primary">warning</span>
                             <h3 className="font-bold text-lg">Critical Requests ({criticalRequests.length})</h3>
                        </div>
                        {criticalRequests.length === 0 ? (
                            <div className="text-center py-8 text-slate-500">
                                <span className="material-symbols-outlined text-4xl mb-2">check_circle</span>
                                <p>No critical requests at this time</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                 {criticalRequests.map((req) => (
                                     <CriticalRequestItem 
                                        key={req.id}
                                        id={req.id}
                                        name={req.patientName || 'Patient'} 
                                        sub={req.hospital} 
                                        type={req.bloodType}
                                        donorsNotified={req.donorsNotified}
                                        onReject={() => handleRejectRequest(req.id)}
                                        loading={actionLoading === req.id}
                                     />
                                 ))}
                            </div>
                        )}
                    </div>

                </div>
            )}

            {activeTab === 'history' && (
                <div className="animate-fade-in space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold">Patient Request History</h2>
                        <div className="flex gap-2">
                            <button className="bg-white/10 px-4 py-2 rounded-lg font-bold text-sm hover:bg-white/20">Filter</button>
                            <button className="bg-white/10 px-4 py-2 rounded-lg font-bold text-sm hover:bg-white/20">Export</button>
                        </div>
                    </div>
                    
                    <div className="bg-surface-card rounded-xl overflow-hidden border border-white/5">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                            </div>
                        ) : requests.length === 0 ? (
                            <div className="text-center py-12 text-slate-500">
                                <span className="material-symbols-outlined text-4xl mb-2">inbox</span>
                                <p>No request history found</p>
                            </div>
                        ) : (
                            <table className="w-full text-left text-sm">
                                <thead className="bg-white/5 text-slate-400 uppercase font-bold text-xs">
                                    <tr>
                                        <th className="p-4">ID</th>
                                        <th className="p-4">Patient Name</th>
                                        <th className="p-4">Blood Type</th>
                                        <th className="p-4">Hospital</th>
                                        <th className="p-4">Date</th>
                                        <th className="p-4">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {requests.map((item) => (
                                        <tr key={item.id} className="hover:bg-white/5 transition-colors">
                                            <td className="p-4 font-mono text-xs text-slate-400">#{item.id.slice(0, 8)}</td>
                                            <td className="p-4 font-bold">{item.patientName}</td>
                                            <td className="p-4"><span className="bg-white/10 px-2 py-1 rounded text-xs font-bold">{item.bloodType}</span></td>
                                            <td className="p-4 text-slate-300">{item.hospital}</td>
                                            <td className="p-4 text-slate-400">{formatDate(item.createdAt)}</td>
                                            <td className="p-4">
                                                <span className={`text-xs font-bold uppercase ${
                                                    item.status === 'Fulfilled' ? 'text-success' : 
                                                    item.status === 'Searching' ? 'text-warning' :
                                                    item.status === 'Accepted' ? 'text-blue-400' :
                                                    item.status === 'Cancelled' ? 'text-slate-500' : 'text-primary'
                                                }`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            )}

            {activeTab === 'donors' && (
                 <div className="animate-fade-in space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold">Donor Management</h2>
                        <button className="bg-white/10 px-4 py-2 rounded-lg font-bold text-sm hover:bg-white/20">Export List</button>
                    </div>
                    
                    {/* Pending Verifications - Real Data */}
                    {pendingDonors.length > 0 && (
                        <div className="bg-warning/10 border border-warning/20 rounded-xl p-6">
                             <h3 className="text-warning font-bold flex items-center gap-2 mb-4">
                                 <span className="material-symbols-outlined">gavel</span>
                                 Pending Verification ({pendingDonors.length})
                             </h3>
                             <div className="space-y-3">
                                 {pendingDonors.map(donor => (
                                     <div key={donor.id} className="bg-surface-card p-4 rounded-lg flex items-center justify-between">
                                         <div className="flex items-center gap-4">
                                             <div className="size-10 rounded-full bg-white/10 flex items-center justify-center font-bold">
                                                 {(donor.userName || 'U').charAt(0)}
                                             </div>
                                             <div>
                                                 <p className="font-bold">{donor.userName || 'Unknown'}</p>
                                                 <p className="text-xs text-slate-400">{donor.bloodType} • {donor.location || 'Unknown location'}</p>
                                             </div>
                                         </div>
                                         <div className="flex gap-2">
                                             <button 
                                                 onClick={() => handleVerifyDonor(donor.id)} 
                                                 disabled={actionLoading === donor.id}
                                                 className="bg-success text-white px-3 py-1 rounded-lg text-xs font-bold hover:bg-success/80 disabled:opacity-50"
                                             >
                                                 {actionLoading === donor.id ? 'Loading...' : 'Verify'}
                                             </button>
                                             <button 
                                                 onClick={() => handleRejectDonor(donor.id)} 
                                                 disabled={actionLoading === donor.id}
                                                 className="bg-white/10 text-slate-300 px-3 py-1 rounded-lg text-xs font-bold hover:bg-white/20 disabled:opacity-50"
                                             >
                                                 Reject
                                             </button>
                                         </div>
                                     </div>
                                 ))}
                             </div>
                        </div>
                    )}

                    {/* Verified Donors Table - Real Data */}
                    <div className="bg-surface-card rounded-xl overflow-hidden border border-white/5">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                            </div>
                        ) : (
                            <table className="w-full text-left text-sm">
                                <thead className="bg-white/5 text-slate-400 uppercase font-bold text-xs">
                                    <tr>
                                        <th className="p-4">Name</th>
                                        <th className="p-4">Type</th>
                                        <th className="p-4">Location</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {donors.filter(d => d.isVerified).map((donor) => (
                                        <tr key={donor.id} className="hover:bg-white/5 transition-colors">
                                            <td className="p-4 font-bold flex items-center gap-2">
                                                {donor.userName || 'Unknown'}
                                                {donor.isVerified && <span className="material-symbols-outlined text-success text-[14px]">verified</span>}
                                            </td>
                                            <td className="p-4">{donor.bloodType}</td>
                                            <td className="p-4">{donor.location || 'Unknown'}</td>
                                            <td className="p-4">
                                                <span className={`font-bold ${donor.status === 'Active' ? 'text-green-500' : 'text-slate-500'}`}>
                                                    {donor.status}
                                                </span>
                                            </td>
                                            <td className="p-4 flex gap-2">
                                                <button className="text-primary hover:underline text-xs">Edit</button>
                                                <button 
                                                    onClick={() => handleRemoveDonor(donor.id)} 
                                                    disabled={actionLoading === donor.id}
                                                    className="text-slate-400 hover:text-white text-xs disabled:opacity-50"
                                                >
                                                    Remove
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {donors.filter(d => d.isVerified).length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="p-8 text-center text-slate-500">
                                                No verified donors found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                 </div>
            )}

            {activeTab === 'sponsors' && (
                <div className="animate-fade-in space-y-6 pb-20 md:pb-0">
                    <div className="flex items-center justify-between">
                        <h2 className="font-bold text-2xl">Partner Network</h2>
                        <button className="bg-primary hover:bg-primary-dark px-4 py-2 rounded-lg font-bold text-sm">Add Sponsor</button>
                    </div>
                    
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <span className="material-symbols-outlined animate-spin text-primary text-3xl">progress_activity</span>
                        </div>
                    ) : sponsors.length === 0 ? (
                        <div className="text-center py-12 text-slate-500">
                            <span className="material-symbols-outlined text-4xl mb-2">business</span>
                            <p>No sponsors registered yet</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {sponsors.map(sponsor => (
                                <SponsorCard 
                                    key={sponsor.id}
                                    name={sponsor.organizationName} 
                                    tier={sponsor.tier} 
                                    contribution={sponsor.contribution.toString()} 
                                    status={sponsor.status} 
                                    logo="business" 
                                    color={sponsor.tier === 'Platinum' ? 'text-primary' : sponsor.tier === 'Gold' ? 'text-warning' : 'text-slate-400'}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'analytics' && (
                 <div className="animate-fade-in space-y-6">
                    <h2 className="text-2xl font-bold">System Analytics</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="bg-surface-card p-6 rounded-xl border border-white/5 h-64 flex items-center justify-center text-slate-500">
                             [Donation Trends Chart]
                         </div>
                         <div className="bg-surface-card p-6 rounded-xl border border-white/5 h-64 flex items-center justify-center text-slate-500">
                             [Regional Demand Heatmap]
                         </div>
                    </div>
                 </div>
            )}

            {activeTab === 'database' && (
                 <div className="animate-fade-in space-y-6">
                    <h2 className="text-2xl font-bold">Database Management</h2>
                    <AdminCleanupPanel />
                 </div>
            )}

          </main>
      </div>

      {/* FAB (Mobile Only) */}
      <div className="md:hidden absolute bottom-24 right-4 z-40">
         <button className="size-14 rounded-full bg-primary hover:bg-primary-dark text-white shadow-xl shadow-primary/30 flex items-center justify-center transition-transform hover:scale-105 active:scale-95">
             <span className="material-symbols-outlined text-2xl">campaign</span>
         </button>
      </div>

      {/* Admin Nav (Mobile Only) */}
      <nav className="md:hidden sticky bottom-0 w-full bg-surface-dark border-t border-white/5 pb-6 pt-3 px-6 flex justify-between z-30">
         <NavIcon icon="dashboard" label="Dash" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
         <NavIcon icon="receipt_long" label="History" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
         <NavIcon icon="volunteer_activism" label="Donors" active={activeTab === 'donors'} onClick={() => setActiveTab('donors')} />
         <NavIcon icon="handshake" label="Sponsors" active={activeTab === 'sponsors'} onClick={() => setActiveTab('sponsors')} />
      </nav>
    </div>
  );
}

const OverviewMetric = ({ icon, label, value, subLabel, subLabelColor, color, iconBg, loading }: any) => (
    <div className="bg-surface-card p-6 rounded-2xl border border-white/5 flex flex-col justify-between h-32 relative overflow-hidden">
        <div className="flex justify-between items-start z-10">
             <div className={`${iconBg} p-2 rounded-lg`}>
                <span className={`material-symbols-outlined ${color}`}>{icon}</span>
             </div>
             {subLabel && <span className={`text-xs font-bold ${subLabelColor || 'text-success'}`}>{subLabel}</span>}
        </div>
        <div className="z-10">
            {loading ? (
                <div className="h-8 w-16 bg-white/10 animate-pulse rounded"></div>
            ) : (
                <h3 className="text-3xl font-bold text-white mt-2">{value}</h3>
            )}
            <p className="text-xs text-slate-400 font-medium">{label}</p>
        </div>
    </div>
);

const BloodTypeCard = ({ type, count }: any) => (
    <div className="bg-background-dark/50 rounded-lg p-3 flex flex-col items-center justify-center border border-white/5">
        <div className="size-10 bg-primary rounded-md flex items-center justify-center text-white font-bold text-sm mb-2 shadow-lg shadow-primary/20">
            {type}
        </div>
        <span className="text-xl font-bold text-white">{count}</span>
    </div>
);

const UrgencyRow = ({ label, count, color, trackColor, textColor, total }: any) => {
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    return (
        <div className="flex items-center gap-4">
            <span className={`w-20 text-[10px] font-bold ${textColor} uppercase bg-white/5 py-1 px-2 rounded text-center`}>{label}</span>
            <div className={`flex-1 h-2 rounded-full ${trackColor}`}>
                <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }}></div>
            </div>
            <span className="w-6 text-right font-bold text-white">{count}</span>
        </div>
    );
};

const CriticalRequestItem = ({ id, name, sub, type, donorsNotified, onReject, loading }: any) => (
    <div className="p-4 flex items-center justify-between bg-surface-card hover:bg-white/5 transition-colors border-l-4 border-primary rounded-r-xl shadow-lg border-y border-r border-white/5">
        <div className="flex items-center gap-4">
            <div className="size-10 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-md shadow-primary/20">
                {type}
            </div>
            <div>
                <h4 className="font-bold text-white leading-none">{name}</h4>
                <p className="text-xs text-slate-500 mt-1">{sub}</p>
            </div>
        </div>
        <div className="flex items-center gap-4">
            <div className="text-right">
                <p className="text-sm font-bold text-white">0/1 units</p>
                <p className="text-xs text-slate-500">{donorsNotified} notified</p>
            </div>
            <button 
                onClick={onReject}
                disabled={loading}
                className="text-xs text-slate-400 hover:text-primary disabled:opacity-50"
            >
                {loading ? '...' : 'Cancel'}
            </button>
        </div>
    </div>
);

const SponsorCard = ({ name, tier, contribution, status, logo, color }: any) => (
    <div className="bg-surface-card p-4 rounded-xl border border-white/5 flex items-center justify-between group hover:border-white/10 transition-colors">
        <div className="flex items-center gap-4">
            <div className={`size-12 rounded-full bg-white/5 flex items-center justify-center ${color}`}>
                <span className="material-symbols-outlined">{logo}</span>
            </div>
            <div>
                <h4 className="font-bold text-sm">{name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400">{tier}</span>
                    <span className="size-1 rounded-full bg-slate-600"></span>
                    <span className="text-[10px] font-bold text-success">{contribution}L Impact</span>
                </div>
            </div>
        </div>
        <div className={`text-xs font-bold px-2 py-1 rounded capitalize ${status === 'Active' ? 'bg-success/10 text-success' : 'bg-white/5 text-slate-400'}`}>
            {status}
        </div>
    </div>
);

const NavIcon = ({ icon, label, active, onClick }: any) => (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 cursor-pointer group ${active ? 'text-primary' : 'text-slate-400 hover:text-white'}`}>
        <span className={`material-symbols-outlined group-hover:scale-110 transition-transform ${active ? 'material-symbols-filled' : ''}`}>{icon}</span>
        <span className="text-[10px] font-bold">{label}</span>
    </button>
)

const SidebarIcon = ({ icon, label, active, onClick }: any) => (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-colors ${active ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
        <span className="material-symbols-outlined lg:text-2xl">{icon}</span>
        <span className="hidden lg:block text-sm font-bold">{label}</span>
    </button>
)
