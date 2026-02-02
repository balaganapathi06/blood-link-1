import React, { useState } from 'react';
import { Campaign } from '../App';
import { useAuth } from '../src/context/AuthContext';

interface SponsorPortalProps {
    onBack: () => void;
    campaigns: Campaign[];
    onAddCampaign: (campaign: Campaign) => void;
}

export default function SponsorPortal({ onBack, campaigns, onAddCampaign }: SponsorPortalProps) {
  const { user, sponsorProfile, logOut, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState('Gift Card / Voucher');
  const [formTarget, setFormTarget] = useState('All Donors');
  const [formCount, setFormCount] = useState('');
  const [formValue, setFormValue] = useState('');

  const handleLogout = async () => {
    await logOut();
    onBack();
  };

  const handleCreateCampaign = () => {
    // Logic to determine icon and color based on type
    let icon = 'card_giftcard';
    let color = 'text-primary';
    let bg = 'bg-primary';

    if (formType.includes('Food')) { icon = 'restaurant'; color = 'text-warning'; bg = 'bg-warning'; }
    else if (formType.includes('Coffee')) { icon = 'local_cafe'; color = 'text-success'; bg = 'bg-success'; }
    else if (formType.includes('Product')) { icon = 'shopping_bag'; color = 'text-blue-400'; bg = 'bg-blue-400'; }
    else if (formType.includes('Transport')) { icon = 'directions_car'; color = 'text-purple-400'; bg = 'bg-purple-400'; }

    const newCampaign: Campaign = {
        id: Date.now(),
        title: formTitle || "New Campaign",
        subtitle: `${formTarget} • ${formValue}`,
        icon: icon,
        color: color,
        bg: bg,
        stat1: "0 claimed today",
        stat2: "Just Started",
        active: true,
        sponsorName: sponsorProfile?.organizationName || "Sponsor"
    };

    onAddCampaign(newCampaign);
    
    // Reset form
    setFormTitle('');
    setFormCount('');
    setFormValue('');
    
    // Redirect
    setActiveTab('campaigns');
  };

  // Sponsor stats from profile
  const sponsorStats = {
    organizationName: sponsorProfile?.organizationName || 'Sponsor',
    tier: sponsorProfile?.tier || 'Bronze',
    status: sponsorProfile?.status || 'Active',
    industry: sponsorProfile?.industry || 'Other',
  };

  // Auth loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background-dark text-white flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-primary text-5xl animate-spin">progress_activity</span>
          <p className="mt-4 text-slate-400">Loading sponsor portal...</p>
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

  return (
    <div className="min-h-screen bg-background-dark text-white font-display flex flex-col md:flex-row md:overflow-hidden">
      
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-surface-card border-r border-white/5 h-screen sticky top-0">
         <div className="p-6 border-b border-white/5 flex items-center gap-3">
             <div className="size-10 rounded-full bg-success/20 flex items-center justify-center text-success">
                 <span className="material-symbols-outlined">handshake</span>
             </div>
             <span className="font-bold text-lg tracking-tight">Partner Portal</span>
        </div>
        <nav className="flex-1 p-4 space-y-2">
            <SidebarItem icon="dashboard" label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
            <SidebarItem icon="campaign" label="Campaigns" active={activeTab === 'campaigns' || activeTab === 'create-campaign'} onClick={() => setActiveTab('campaigns')} />
            <SidebarItem icon="analytics" label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
            <SidebarItem icon="settings" label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </nav>
        <div className="p-4 border-t border-white/5">
             <button onClick={handleLogout} className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors w-full p-2 rounded-lg hover:bg-white/5">
                <span className="material-symbols-outlined">logout</span>
                <span className="font-bold text-sm">Sign Out</span>
             </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
          {/* Header */}
          <header className="sticky top-0 z-30 bg-background-dark/95 backdrop-blur-md p-4 md:px-8 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-3">
                 <div className="relative">
                     <img src="https://picsum.photos/100/100?random=2" alt="Partner" className="size-10 rounded-full border border-white/10" />
                     <div className="absolute bottom-0 right-0 size-3 bg-success rounded-full border-2 border-background-dark"></div>
                 </div>
                 <div>
                     <p className="text-xs text-slate-400 uppercase tracking-wide">Partner</p>
                     <h2 className="font-bold text-sm">{sponsorStats.organizationName}</h2>
                 </div>
            </div>
            <button onClick={handleLogout} className="md:hidden size-10 rounded-full bg-surface-card flex items-center justify-center hover:bg-white/10 transition-colors">
                <span className="material-symbols-outlined">logout</span>
            </button>
             <div className="hidden md:flex items-center gap-4">
                 <span className="text-sm font-bold text-slate-400">{new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                 <div className="size-10 rounded-full bg-surface-card flex items-center justify-center border border-white/10">
                     <span className="material-symbols-outlined">notifications</span>
                 </div>
            </div>
          </header>

          <main className="p-4 md:p-8 space-y-6 md:space-y-8 max-w-7xl mx-auto w-full">
            {activeTab === 'dashboard' && (
                <div className="animate-fade-in space-y-6">
                    {/* Demo Banner */}
                    <div className="bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-center gap-3">
                        <span className="material-symbols-outlined text-warning">info</span>
                        <p className="text-sm text-warning">
                            ⚠️ <strong>Demo Mode:</strong> Sponsor metrics shown are simulated for demonstration purposes. This data is read-only and does not affect real donor, patient, or admin operations.
                        </p>
                    </div>

                    {/* Welcome */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <h1 className="text-3xl md:text-4xl font-bold leading-tight">Welcome back,<br /><span className="text-primary">{user?.name || sponsorStats.organizationName}</span></h1>
                        <button onClick={() => setActiveTab('create-campaign')} className="hidden md:flex bg-primary hover:bg-primary-dark text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-primary/20 items-center justify-center gap-2 transition-transform active:scale-[0.98]">
                            <span className="material-symbols-outlined">add_circle</span>
                            Create Campaign
                        </button>
                    </div>

                    {/* Metrics - DEMO DATA */}
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Impact Metrics</h2>
                                <span className="text-[8px] font-bold bg-warning/20 text-warning px-1.5 py-0.5 rounded uppercase">Demo</span>
                            </div>
                            <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-1 rounded">This Month</span>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <MetricCard 
                                icon="water_drop" 
                                label="Donors Rewarded" 
                                value="450" 
                                unit="" 
                                trend="+15%" 
                                trendUp={true}
                                isDemo={true}
                            />
                            <MetricCard 
                                icon="favorite" 
                                label="Lives Impacted" 
                                value="1.3k" 
                                trend="+5%" 
                                trendUp={true} 
                                iconColor="text-slate-400"
                                isDemo={true}
                            />
                            <MetricCard 
                                icon="redeem" 
                                label="Vouchers Claimed" 
                                value="850" 
                                trend="+12%" 
                                trendUp={true} 
                                iconColor="text-warning"
                                isDemo={true}
                            />
                            <MetricCard 
                                icon="visibility" 
                                label="Brand Views" 
                                value="12k" 
                                trend="+8%" 
                                trendUp={true} 
                                iconColor="text-blue-400"
                                isDemo={true}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Campaign Progress - Spans 1 col - DEMO DATA */}
                        <div className="lg:col-span-1 bg-surface-card rounded-2xl p-6 border border-white/5 space-y-4 h-fit">
                            <h3 className="font-bold text-lg mb-2">Active Campaign</h3>
                            <div className="flex justify-between items-end">
                                <div>
                                    <p className="text-xs text-slate-400 uppercase font-bold mb-1">Vouchers Redeemed</p>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-4xl font-bold">450</span>
                                        <span className="text-sm text-slate-500 font-medium">/ 500</span>
                                    </div>
                                </div>
                                <span className="bg-slate-700 text-slate-300 text-xs font-bold px-2 py-1 rounded">90%</span>
                            </div>
                            <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
                                <div className="bg-gradient-to-r from-primary to-rose-400 h-full rounded-full w-[90%] shadow-[0_0_10px_rgba(226,29,72,0.5)]"></div>
                            </div>
                            <p className="text-xs text-slate-500">50 vouchers remaining for this campaign. <span className="text-primary cursor-pointer hover:underline">Top up now</span></p>
                        </div>

                        {/* Active Rewards List - Spans 2 cols */}
                        <div className="lg:col-span-2">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">Active Rewards</h2>
                                <button onClick={() => setActiveTab('campaigns')} className="text-xs font-bold text-primary hover:underline">View All</button>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {campaigns.slice(0, 2).map(camp => (
                                    <RewardItem 
                                        key={camp.id}
                                        icon={camp.icon}
                                        title={camp.title} 
                                        subtitle={camp.subtitle}
                                        stat1={camp.stat1}
                                        stat2={camp.stat2}
                                        active={camp.active}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'campaigns' && (
                <div className="animate-fade-in space-y-6">
                    <div className="flex justify-between items-center">
                         <h2 className="text-2xl font-bold">Your Campaigns</h2>
                         <button onClick={() => setActiveTab('create-campaign')} className="bg-primary hover:bg-primary-dark px-4 py-2 rounded-lg text-white font-bold text-sm">New Campaign</button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {campaigns.map(camp => (
                             <RewardItem 
                                key={camp.id}
                                icon={camp.icon} 
                                title={camp.title} 
                                subtitle={camp.subtitle}
                                stat1={camp.stat1}
                                stat2={camp.stat2}
                                active={camp.active}
                             />
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'create-campaign' && (
                <div className="animate-fade-in max-w-2xl mx-auto space-y-6">
                    <div className="flex items-center gap-4 mb-6">
                        <button onClick={() => setActiveTab('campaigns')} className="size-10 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10">
                            <span className="material-symbols-outlined">arrow_back</span>
                        </button>
                        <h2 className="text-2xl font-bold">Fund New Reward Campaign</h2>
                    </div>

                    <div className="bg-surface-card border border-white/5 rounded-2xl p-6 space-y-6">
                        
                        <div className="bg-primary/10 border border-primary/20 p-4 rounded-xl flex gap-3">
                            <span className="material-symbols-outlined text-primary">info</span>
                            <p className="text-sm text-slate-300">Sponsoring rewards directly encourages donor participation. Your brand will be featured to donors during the donation process.</p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400">Campaign Title</label>
                            <input 
                                type="text" 
                                placeholder="e.g. Free Coffee for Donors" 
                                className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder:text-slate-600 focus:border-primary outline-none"
                                value={formTitle}
                                onChange={(e) => setFormTitle(e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-400">Reward Type</label>
                                <select 
                                    className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:border-primary outline-none"
                                    value={formType}
                                    onChange={(e) => setFormType(e.target.value)}
                                >
                                    <option>Gift Card / Voucher</option>
                                    <option>Coffee / Food</option>
                                    <option>Physical Product</option>
                                    <option>Service Discount</option>
                                    <option>Transport Credit</option>
                                    <option>Charity Donation</option>
                                </select>
                            </div>
                             <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-400">Target Audience</label>
                                <select 
                                    className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white focus:border-primary outline-none"
                                    value={formTarget}
                                    onChange={(e) => setFormTarget(e.target.value)}
                                >
                                    <option>All Donors</option>
                                    <option>First Time Donors</option>
                                    <option>Specific Blood Drive</option>
                                    <option>O- Negative Donors</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                             <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-400">Number of Rewards</label>
                                <input 
                                    type="number" 
                                    placeholder="100" 
                                    className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder:text-slate-600 focus:border-primary outline-none"
                                    value={formCount}
                                    onChange={(e) => setFormCount(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-slate-400">Value Per Reward</label>
                                <input 
                                    type="text" 
                                    placeholder="$5.00" 
                                    className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white placeholder:text-slate-600 focus:border-primary outline-none"
                                    value={formValue}
                                    onChange={(e) => setFormValue(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-400">Terms & Redemption Instructions</label>
                            <textarea className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white h-24 resize-none placeholder:text-slate-600 focus:border-primary outline-none" placeholder="e.g. Valid at any downtown location. Show code at checkout."></textarea>
                        </div>

                        <button onClick={handleCreateCampaign} className="w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 transition-transform active:scale-[0.98] flex items-center justify-center gap-2">
                            <span className="material-symbols-outlined">rocket_launch</span>
                            Launch & Fund Campaign
                        </button>
                    </div>
                </div>
            )}

            {activeTab === 'analytics' && (
                <div className="animate-fade-in space-y-6">
                    {/* Demo Banner */}
                    <div className="bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-center gap-3">
                        <span className="material-symbols-outlined text-warning">info</span>
                        <p className="text-sm text-warning">
                            ⚠️ <strong>Demo Mode:</strong> Analytics data shown is simulated for demonstration purposes.
                        </p>
                    </div>
                    <h2 className="text-2xl font-bold">Performance Analytics</h2>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                         <div className="bg-surface-card p-6 rounded-xl border border-warning/20 h-64 flex flex-col items-center justify-center text-slate-500 relative">
                             <span className="absolute top-2 right-2 text-[8px] font-bold bg-warning/20 text-warning px-1 py-0.5 rounded uppercase">Demo</span>
                             [Redemption Rate Chart - Simulated]
                         </div>
                         <div className="bg-surface-card p-6 rounded-xl border border-warning/20 h-64 flex flex-col items-center justify-center text-slate-500 relative">
                             <span className="absolute top-2 right-2 text-[8px] font-bold bg-warning/20 text-warning px-1 py-0.5 rounded uppercase">Demo</span>
                             [Demographic Breakdown - Simulated]
                         </div>
                    </div>
                </div>
            )}

            {activeTab === 'settings' && (
                <div className="animate-fade-in max-w-2xl mx-auto space-y-6">
                     <h2 className="text-2xl font-bold">Account Settings</h2>
                     <div className="bg-surface-card border border-white/5 rounded-2xl p-6 space-y-6">
                        <div className="space-y-2">
                             <label className="text-sm font-bold text-slate-400">Organization Name</label>
                             <input type="text" value={sponsorStats.organizationName} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white" readOnly />
                        </div>
                        <div className="space-y-2">
                             <label className="text-sm font-bold text-slate-400">Contact Email</label>
                             <input type="email" value={sponsorProfile?.contactEmail || user?.email || ''} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white" readOnly />
                        </div>
                        <div className="space-y-2">
                             <label className="text-sm font-bold text-slate-400">Industry</label>
                             <input type="text" value={sponsorStats.industry} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 text-white" readOnly />
                        </div>
                        <div className="space-y-2">
                             <label className="text-sm font-bold text-slate-400">Tier & Status</label>
                             <div className="flex gap-3">
                                 <span className="px-3 py-1 bg-success/20 text-success rounded-full text-sm font-bold">{sponsorStats.tier}</span>
                                 <span className="px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-bold">{sponsorStats.status}</span>
                             </div>
                        </div>
                        <div className="pt-4 border-t border-white/5">
                             <button className="text-primary font-bold text-sm">Update API Keys</button>
                        </div>
                     </div>
                     <button onClick={handleLogout} className="w-full py-4 text-primary font-bold bg-primary/10 rounded-xl hover:bg-primary/20 transition-colors">
                         Log Out
                     </button>
                </div>
            )}
             
             {/* Mobile CTA */}
             {activeTab !== 'create-campaign' && (
                <button onClick={() => setActiveTab('create-campaign')} className="md:hidden w-full bg-primary hover:bg-primary-dark text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]">
                    <span className="material-symbols-outlined">add_circle</span>
                    Fund New Rewards
                </button>
             )}
          </main>

          {/* Bottom Nav (Mobile Only) */}
          <nav className="md:hidden sticky bottom-0 w-full bg-background-dark border-t border-white/5 pb-6 pt-2 px-6 flex justify-between z-40">
            <NavButton icon="dashboard" label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
            <NavButton icon="campaign" label="Campaigns" active={activeTab === 'campaigns' || activeTab === 'create-campaign'} onClick={() => setActiveTab('campaigns')} />
            <NavButton icon="analytics" label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
            <NavButton icon="settings" label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
          </nav>
      </div>
    </div>
  );
}

const SidebarItem = ({ icon, label, active, onClick }: any) => (
    <button 
        onClick={onClick}
        className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
    >
        <span className={`material-symbols-outlined ${active ? 'material-symbols-filled' : ''}`}>{icon}</span>
        <span className="font-bold text-sm">{label}</span>
    </button>
);

const MetricCard = ({ icon, label, value, unit, trend, trendUp, iconColor = "text-primary", isDemo = false }: any) => (
    <div className={`bg-surface-card p-5 rounded-2xl border transition-colors relative ${isDemo ? 'border-warning/20' : 'border-white/5 hover:border-white/10'}`}>
        {isDemo && (
            <div className="absolute top-2 right-2">
                <span className="text-[8px] font-bold bg-warning/20 text-warning px-1 py-0.5 rounded uppercase">Demo</span>
            </div>
        )}
        <div className="flex items-center gap-2 mb-2">
            <span className={`material-symbols-outlined ${iconColor}`}>{icon}</span>
            <span className="text-xs font-bold uppercase text-slate-400">{label}</span>
        </div>
        <p className="text-3xl md:text-4xl font-extrabold tracking-tight mt-2">{value}<span className="text-lg ml-0.5 font-medium text-slate-500">{unit}</span></p>
        <div className="flex items-center gap-1 mt-2 text-success text-xs font-bold">
            <span className="material-symbols-outlined text-sm">trending_up</span>
            {trend}
        </div>
    </div>
);

const RewardItem = ({ icon, title, subtitle, stat1, stat2, active, paused }: any) => (
    <div className={`relative bg-surface-card p-5 rounded-xl border border-white/5 overflow-hidden group hover:bg-white/5 transition-colors ${paused ? 'opacity-60' : ''}`}>
        <div className={`absolute top-0 left-0 w-1 h-full ${active ? 'bg-success' : 'bg-warning'}`}></div>
        <div className="flex justify-between items-start mb-3">
            <div className="flex gap-3">
                <div className="size-12 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-slate-400">{icon}</span>
                </div>
                <div className="min-w-0">
                    <h3 className="font-bold truncate pr-2">{title}</h3>
                    <p className="text-sm text-slate-400 truncate pr-2">{subtitle}</p>
                </div>
            </div>
            <button className="text-slate-500 hover:text-white">
                <span className="material-symbols-outlined">more_vert</span>
            </button>
        </div>
        
        <div className="h-px bg-white/5 w-full my-3"></div>
        
        <div className="flex flex-col xl:flex-row xl:items-center justify-between text-xs gap-2">
            <div className="flex flex-col sm:flex-row sm:gap-4 text-slate-400 gap-1">
                <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">redeem</span> {stat1}
                </span>
                {stat2 && (
                     <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">schedule</span> {stat2}
                    </span>
                )}
            </div>
            <span className={`w-fit px-2 py-0.5 rounded uppercase font-bold tracking-wide flex items-center gap-1 ${active ? 'text-success bg-success/10' : 'text-warning bg-warning/10'}`}>
                {active && <span className="size-1.5 rounded-full bg-success animate-pulse"></span>}
                {active ? 'Active' : 'Paused'}
            </span>
        </div>
    </div>
);

const NavButton = ({ icon, label, active, onClick }: any) => (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 w-16 group ${active ? 'text-primary' : 'text-slate-500 hover:text-white'}`}>
        <span className={`material-symbols-outlined text-2xl group-hover:scale-110 transition-transform ${active ? 'material-symbols-filled' : ''}`}>{icon}</span>
        <span className="text-[10px] font-bold">{label}</span>
    </button>
);