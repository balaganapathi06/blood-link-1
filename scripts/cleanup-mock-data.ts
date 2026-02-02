// ============================================
// BloodLink - Cleanup Script
// Run this to remove mock/seed data from Firestore
// Usage: npx ts-node scripts/cleanup-mock-data.ts
// ============================================

import { 
  cleanupAllMockData, 
  cleanupOrphanedData,
  printCollectionStats 
} from '../src/services/cleanupService';

async function main() {
  console.log('🧹 BloodLink - Mock Data Cleanup Tool\n');
  console.log('This will remove ONLY mock/seed data:');
  console.log('  ✓ Seeded hospitals');
  console.log('  ✓ Seeded rewards');
  console.log('\nUser data will be PRESERVED:');
  console.log('  ✓ users');
  console.log('  ✓ donors');
  console.log('  ✓ patients');
  console.log('  ✓ sponsors');
  console.log('  ✓ bloodRequests');
  console.log('  ✓ donations');
  console.log('  ✓ campaigns');
  console.log('  ✓ pointTransactions\n');
  
  // Show current stats
  console.log('📊 BEFORE CLEANUP:');
  await printCollectionStats();
  
  // Run cleanup
  console.log('🔄 Running cleanup...\n');
  const result = await cleanupAllMockData();
  
  console.log('\n📋 Cleanup Results:');
  console.log(`   Hospitals: ${result.hospitals.message}`);
  console.log(`   Rewards: ${result.rewards.message}`);
  console.log(`   Total deleted: ${result.totalDeleted} documents`);
  
  // Also cleanup orphaned data
  console.log('\n🔍 Checking for orphaned data...');
  const orphaned = await cleanupOrphanedData();
  console.log(`   Orphaned donations removed: ${orphaned.donations}`);
  console.log(`   Orphaned transactions removed: ${orphaned.transactions}`);
  
  // Show final stats
  console.log('\n📊 AFTER CLEANUP:');
  await printCollectionStats();
  
  console.log('✅ Cleanup complete!\n');
}

main().catch(console.error);
