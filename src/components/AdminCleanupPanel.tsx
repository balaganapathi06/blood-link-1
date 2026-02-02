// ============================================
// BloodLink - Admin Cleanup Panel
// UI for removing mock/seed data
// ============================================

import React, { useState } from 'react';
import {
  cleanupAllMockData,
  cleanupOrphanedData,
  getCollectionStats,
} from '../services/cleanupService';

interface CleanupResult {
  hospitals: { success: boolean; deleted: number; message: string };
  rewards: { success: boolean; deleted: number; message: string };
  totalDeleted: number;
}

export function AdminCleanupPanel() {
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [result, setResult] = useState<CleanupResult | null>(null);
  const [orphanResult, setOrphanResult] = useState<{ donations: number; transactions: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getCollectionStats();
      setStats(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const runCleanup = async () => {
    if (!confirm('Are you sure you want to remove all mock/seed data? This cannot be undone.')) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    
    try {
      const cleanupResult = await cleanupAllMockData();
      setResult(cleanupResult);
      
      // Refresh stats after cleanup
      const newStats = await getCollectionStats();
      setStats(newStats);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const runOrphanCleanup = async () => {
    if (!confirm('Remove orphaned donations/transactions? This will delete data not linked to existing users.')) {
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const orphanedResult = await cleanupOrphanedData();
      setOrphanResult(orphanedResult);
      
      // Refresh stats
      const newStats = await getCollectionStats();
      setStats(newStats);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-surface-card border border-white/10 rounded-2xl p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white">Database Cleanup</h3>
          <p className="text-sm text-slate-400 mt-1">Remove mock/seed data from Firestore</p>
        </div>
        <button
          onClick={loadStats}
          disabled={isLoading}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {isLoading ? 'Loading...' : 'Refresh Stats'}
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Collection Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard label="Users" value={stats.users || 0} color="text-blue-400" />
          <StatCard label="Donors" value={stats.donors || 0} color="text-green-400" />
          <StatCard label="Patients" value={stats.patients || 0} color="text-purple-400" />
          <StatCard label="Sponsors" value={stats.sponsors || 0} color="text-yellow-400" />
          <StatCard label="Requests" value={stats.bloodRequests || 0} color="text-red-400" />
          <StatCard label="Donations" value={stats.donations || 0} color="text-pink-400" />
          <StatCard label="Campaigns" value={stats.campaigns || 0} color="text-orange-400" />
          <StatCard label="Transactions" value={stats.pointTransactions || 0} color="text-cyan-400" />
          <StatCard label="Hospitals" value={stats.hospitals || 0} color="text-slate-400" isMock />
          <StatCard label="Rewards" value={stats.rewards || 0} color="text-slate-400" isMock />
        </div>
      )}

      {/* Cleanup Actions */}
      <div className="border-t border-white/10 pt-6 space-y-4">
        <h4 className="font-bold text-white">Cleanup Actions</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Remove Mock Data */}
          <div className="bg-white/5 rounded-xl p-4">
            <h5 className="font-medium text-white mb-2">Remove Seed Data</h5>
            <p className="text-xs text-slate-400 mb-4">
              Deletes seeded hospitals and rewards. User data is preserved.
            </p>
            <button
              onClick={runCleanup}
              disabled={isLoading}
              className="w-full py-2 bg-warning/20 hover:bg-warning/30 text-warning rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : 'Remove Mock Data'}
            </button>
          </div>

          {/* Remove Orphaned Data */}
          <div className="bg-white/5 rounded-xl p-4">
            <h5 className="font-medium text-white mb-2">Remove Orphaned Data</h5>
            <p className="text-xs text-slate-400 mb-4">
              Deletes donations/transactions not linked to existing users.
            </p>
            <button
              onClick={runOrphanCleanup}
              disabled={isLoading}
              className="w-full py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
            >
              {isLoading ? 'Processing...' : 'Remove Orphaned Data'}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="bg-success/10 border border-success/20 rounded-xl p-4">
          <h5 className="font-bold text-success mb-2">Cleanup Complete</h5>
          <ul className="text-sm text-slate-300 space-y-1">
            <li>• Hospitals: {result.hospitals.message}</li>
            <li>• Rewards: {result.rewards.message}</li>
            <li className="font-bold text-white pt-2">Total deleted: {result.totalDeleted} documents</li>
          </ul>
        </div>
      )}

      {orphanResult && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
          <h5 className="font-bold text-blue-400 mb-2">Orphan Cleanup Complete</h5>
          <ul className="text-sm text-slate-300 space-y-1">
            <li>• Orphaned donations removed: {orphanResult.donations}</li>
            <li>• Orphaned transactions removed: {orphanResult.transactions}</li>
          </ul>
        </div>
      )}

      {/* Warning */}
      <div className="bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-start gap-3">
        <span className="material-symbols-outlined text-warning">warning</span>
        <div>
          <p className="text-sm text-warning font-medium">Caution</p>
          <p className="text-xs text-slate-400 mt-1">
            These actions are irreversible. Only mock/seed data will be removed. 
            User accounts and their associated data will be preserved.
          </p>
        </div>
      </div>
    </div>
  );
}

// Helper component
function StatCard({ 
  label, 
  value, 
  color,
  isMock = false 
}: { 
  label: string; 
  value: number; 
  color: string;
  isMock?: boolean;
}) {
  return (
    <div className={`bg-white/5 rounded-xl p-4 ${isMock ? 'border border-warning/30' : ''}`}>
      <p className="text-xs text-slate-500 uppercase">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {isMock && <p className="text-xs text-warning mt-1">Mock Data</p>}
    </div>
  );
}

export default AdminCleanupPanel;
