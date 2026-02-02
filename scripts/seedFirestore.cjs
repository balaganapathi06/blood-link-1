// ============================================
// BloodLink - Firestore Seed Script
// Matches exact schema from src/types/index.ts
// Run with: node scripts/seedFirestore.cjs
// ============================================

const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

// Service account credentials (test - will be replaced in production)
const serviceAccount = require('../serviceAccountKey.json');


// Initialize Firebase Admin
initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();
const auth = getAuth();

// ============================================
// Helper to delete all docs in a collection
// ============================================
async function deleteCollection(collectionName) {
  const collectionRef = db.collection(collectionName);
  const snapshot = await collectionRef.get();

  if (snapshot.empty) {
    console.log(`  ${collectionName}: empty`);
    return;
  }

  const batch = db.batch();
  snapshot.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
  console.log(`  ${collectionName}: deleted ${snapshot.size} docs`);
}

// ============================================
// Clear all Firestore collections
// ============================================
async function clearFirestore() {
  console.log('Clearing existing Firestore data...');
  const collections = ['users', 'donors', 'patients', 'sponsors', 'hospitals', 'rewards', 'campaigns', 'bloodRequests', 'donations', 'pointTransactions'];
  for (const col of collections) {
    await deleteCollection(col);
  }
  console.log('All collections cleared.\n');
}

// ============================================
// Create Admin User (matches User interface)
// ============================================
async function createAdminUser() {
  console.log('Creating admin user...');

  const TEST_ADMIN = {
    email: 'admin@bloodlink.com',
    password: 'BloodLink@Admin2024',
    name: 'System Admin',
    phone: '+1234567890'
  };

  let adminUser;
  try {
    adminUser = await auth.getUserByEmail(TEST_ADMIN.email);
    console.log('  Admin exists in Auth:', adminUser.uid);
  } catch (error) {
    adminUser = await auth.createUser({
      email: TEST_ADMIN.email,
      password: TEST_ADMIN.password,
      displayName: TEST_ADMIN.name,
      emailVerified: true,
    });
    console.log('  Created admin in Auth:', adminUser.uid);
  }

  // User interface from schema
  await db.collection('users').doc(adminUser.uid).set({
    email: TEST_ADMIN.email,
    phone: TEST_ADMIN.phone,
    name: TEST_ADMIN.name,
    role: 'admin',  // UserRole
    isOnboardingComplete: true,
    isActive: true,
    lastLoginAt: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  console.log('  Admin profile saved to Firestore\n');
  return adminUser.uid;
}

// ============================================
// Seed Hospitals (matches Hospital interface)
// ============================================
async function seedHospitals() {
  console.log('Seeding hospitals...');

  const hospitals = [
    { name: 'City General Hospital', location: 'Downtown', address: '123 Main St', department: 'Blood Bank' },
    { name: 'Metro Medical Center', location: 'Midtown', address: '456 Health Ave', department: 'Transfusion Unit' },
    { name: 'Community Blood Center', location: 'Westside', address: '789 Care Blvd', department: 'Donation Center' },
    { name: 'Regional Hospital', location: 'Eastside', address: '321 Medical Dr', department: 'Emergency Blood Bank' },
    { name: 'University Medical Center', location: 'Campus', address: '555 University Ave', department: 'Blood Services' },
  ];

  for (const hospital of hospitals) {
    await db.collection('hospitals').add({
      name: hospital.name,
      location: hospital.location,
      address: hospital.address,
      department: hospital.department,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  console.log(`  Added ${hospitals.length} hospitals\n`);
}

// ============================================
// Seed Rewards (matches Reward interface)
// ============================================
async function seedRewards() {
  console.log('Seeding rewards...');

  // RewardCategory: 'Food & Drink' | 'Shopping' | 'Wellness' | 'Entertainment'
  const rewards = [
    { title: 'Coffee Voucher', image: '☕', category: 'Food & Drink', pointsCost: 100, icon: 'local_cafe', active: true },
    { title: 'Free Sandwich', image: '🥪', category: 'Food & Drink', pointsCost: 150, icon: 'lunch_dining', active: true },
    { title: 'Movie Ticket', image: '🎬', category: 'Entertainment', pointsCost: 300, icon: 'movie', active: true },
    { title: 'Spotify Premium 1 Month', image: '🎵', category: 'Entertainment', pointsCost: 400, icon: 'headphones', active: true },
    { title: 'Wellness Kit', image: '💆', category: 'Wellness', pointsCost: 500, icon: 'spa', active: true },
    { title: 'Gym Day Pass', image: '🏋️', category: 'Wellness', pointsCost: 250, icon: 'fitness_center', active: true },
    { title: 'Shopping Voucher $10', image: '🛍️', category: 'Shopping', pointsCost: 400, icon: 'shopping_bag', active: true },
    { title: 'Amazon Gift Card $5', image: '📦', category: 'Shopping', pointsCost: 200, icon: 'card_giftcard', active: true },
  ];

  for (const reward of rewards) {
    await db.collection('rewards').add({
      title: reward.title,
      image: reward.image,
      category: reward.category,
      pointsCost: reward.pointsCost,
      icon: reward.icon,
      active: reward.active,
      createdAt: FieldValue.serverTimestamp(),
    });
  }
  console.log(`  Added ${rewards.length} rewards\n`);
}

// ============================================
// Seed Donors (matches User + Donor interfaces)
// ============================================
async function seedDonors() {
  console.log('Seeding donors...');

  // BloodType: 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-'
  // DonorStatus: 'Active' | 'Pending' | 'Inactive'
  // DonorTier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum'
  const donors = [
    { email: 'donor1@test.com', name: 'John Donor', phone: '+1-555-1001', bloodType: 'O+', location: 'Downtown', status: 'Active', donorTier: 'Silver', totalDonations: 5, livesSaved: 15 },
    { email: 'donor2@test.com', name: 'Jane Donor', phone: '+1-555-1002', bloodType: 'A-', location: 'Midtown', status: 'Active', donorTier: 'Gold', totalDonations: 12, livesSaved: 36 },
    { email: 'donor3@test.com', name: 'Bob Donor', phone: '+1-555-1003', bloodType: 'B+', location: 'Westside', status: 'Active', donorTier: 'Bronze', totalDonations: 2, livesSaved: 6 },
    { email: 'donor4@test.com', name: 'Sarah Donor', phone: '+1-555-1004', bloodType: 'AB+', location: 'Eastside', status: 'Pending', donorTier: 'Bronze', totalDonations: 0, livesSaved: 0 },
    { email: 'donor5@test.com', name: 'Mike Donor', phone: '+1-555-1005', bloodType: 'O-', location: 'Campus', status: 'Active', donorTier: 'Platinum', totalDonations: 25, livesSaved: 75 },
  ];

  for (const donor of donors) {
    let donorUser;
    try {
      donorUser = await auth.getUserByEmail(donor.email);
    } catch {
      donorUser = await auth.createUser({
        email: donor.email,
        password: 'TestDonor@123',
        displayName: donor.name,
        emailVerified: true,
      });
    }

    // User interface
    await db.collection('users').doc(donorUser.uid).set({
      email: donor.email,
      phone: donor.phone,
      name: donor.name,
      role: 'donor',
      isOnboardingComplete: true,
      isActive: true,
      lastLoginAt: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Donor interface - HealthCriteria: weight, health, travel, tattoo (all boolean)
    await db.collection('donors').doc(donorUser.uid).set({
      userId: donorUser.uid,
      bloodType: donor.bloodType,
      location: donor.location,
      isAvailable: donor.status === 'Active',
      isVerified: donor.totalDonations > 0,
      status: donor.status,
      reliabilityScore: 85 + Math.floor(Math.random() * 15),
      donorTier: donor.donorTier,
      totalDonations: donor.totalDonations,
      livesSaved: donor.livesSaved,
      lastDonationDate: donor.totalDonations > 0 ? Timestamp.fromDate(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)) : null,
      nextEligibleDate: donor.totalDonations > 0 ? Timestamp.fromDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)) : null,
      points: donor.totalDonations * 50,
      healthCriteria: {
        weight: true,
        health: true,
        travel: true,
        tattoo: true,
      },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`  Created donor: ${donor.name} (${donor.bloodType})`);
  }
  console.log('');
}

// ============================================
// Seed Patients (matches User + Patient interfaces)
// ============================================
async function seedPatients() {
  console.log('Seeding patients...');

  const patients = [
    { email: 'patient1@test.com', name: 'Alice Patient', phone: '+1-555-2001' },
    { email: 'patient2@test.com', name: 'Charlie Patient', phone: '+1-555-2002' },
    { email: 'patient3@test.com', name: 'Diana Patient', phone: '+1-555-2003' },
  ];

  for (const patient of patients) {
    let patientUser;
    try {
      patientUser = await auth.getUserByEmail(patient.email);
    } catch {
      patientUser = await auth.createUser({
        email: patient.email,
        password: 'TestPatient@123',
        displayName: patient.name,
        emailVerified: true,
      });
    }

    // User interface
    await db.collection('users').doc(patientUser.uid).set({
      email: patient.email,
      phone: patient.phone,
      name: patient.name,
      role: 'patient',
      isOnboardingComplete: true,
      isActive: true,
      lastLoginAt: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Patient interface
    await db.collection('patients').doc(patientUser.uid).set({
      userId: patientUser.uid,
      name: patient.name,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`  Created patient: ${patient.name}`);
  }
  console.log('');
}

// ============================================
// Seed Sponsors (matches User + Sponsor interfaces)
// ============================================
async function seedSponsors() {
  console.log('Seeding sponsors...');

  // IndustryCategory: 'Food & Beverage' | 'Retail & Shopping' | 'Health & Wellness' | 'Transportation' | 'Entertainment' | 'Other'
  // SponsorTier: 'Platinum' | 'Gold' | 'Silver'
  // SponsorStatus: 'Active' | 'Paused'
  const sponsors = [
    { email: 'sponsor1@test.com', organizationName: 'HealthCorp Inc', phone: '+1-555-3001', industry: 'Health & Wellness', tier: 'Gold', contribution: 50000, status: 'Active' },
    { email: 'sponsor2@test.com', organizationName: 'TechGiving Foundation', phone: '+1-555-3002', industry: 'Other', tier: 'Platinum', contribution: 100000, status: 'Active' },
    { email: 'sponsor3@test.com', organizationName: 'FreshMart Groceries', phone: '+1-555-3003', industry: 'Food & Beverage', tier: 'Silver', contribution: 15000, status: 'Active' },
  ];

  for (const sponsor of sponsors) {
    let sponsorUser;
    try {
      sponsorUser = await auth.getUserByEmail(sponsor.email);
    } catch {
      sponsorUser = await auth.createUser({
        email: sponsor.email,
        password: 'TestSponsor@123',
        displayName: sponsor.organizationName,
        emailVerified: true,
      });
    }

    // User interface
    await db.collection('users').doc(sponsorUser.uid).set({
      email: sponsor.email,
      phone: sponsor.phone,
      name: sponsor.organizationName,
      role: 'sponsor',
      isOnboardingComplete: true,
      isActive: true,
      lastLoginAt: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Sponsor interface
    await db.collection('sponsors').doc(sponsorUser.uid).set({
      userId: sponsorUser.uid,
      organizationName: sponsor.organizationName,
      industry: sponsor.industry,
      tier: sponsor.tier,
      contribution: sponsor.contribution,
      status: sponsor.status,
      contactEmail: sponsor.email,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`  Created sponsor: ${sponsor.organizationName} (${sponsor.tier})`);
  }
  console.log('');
}

// ============================================
// Seed Campaigns (matches Campaign interface)
// ============================================
async function seedCampaigns() {
  console.log('Seeding campaigns...');

  // Get sponsor IDs
  const sponsorsSnapshot = await db.collection('sponsors').get();
  const sponsorDocs = sponsorsSnapshot.docs;

  if (sponsorDocs.length === 0) {
    console.log('  No sponsors found, skipping campaigns\n');
    return;
  }

  // RewardType: 'Gift Card / Voucher' | 'Coffee / Food' | 'Physical Product' | 'Service Discount' | 'Transport Credit' | 'Charity Donation'
  // TargetAudience: 'All Donors' | 'First Time Donors' | 'Specific Blood Drive' | 'O- Negative Donors'
  const campaigns = [
    {
      sponsorIndex: 0,
      title: 'Coffee for Heroes',
      subtitle: 'Free coffee for every donation',
      icon: '☕',
      color: '#6B4423',
      bg: '#FFF8E7',
      rewardType: 'Coffee / Food',
      targetAudience: 'All Donors',
      totalRewards: 500,
      claimedCount: 127,
      valuePerReward: '$5',
      termsAndInstructions: 'Show your donation receipt at any participating cafe.',
      active: true,
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
    {
      sponsorIndex: 1,
      title: 'Tech Thank You',
      subtitle: '$25 Amazon Gift Card',
      icon: '🎁',
      color: '#FF9900',
      bg: '#FFF4E6',
      rewardType: 'Gift Card / Voucher',
      targetAudience: 'First Time Donors',
      totalRewards: 200,
      claimedCount: 45,
      valuePerReward: '$25',
      termsAndInstructions: 'Gift card code will be emailed within 48 hours of verified donation.',
      active: true,
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    },
    {
      sponsorIndex: 2,
      title: 'Grocery Rewards',
      subtitle: '10% off your next shop',
      icon: '🛒',
      color: '#2E7D32',
      bg: '#E8F5E9',
      rewardType: 'Service Discount',
      targetAudience: 'All Donors',
      totalRewards: 1000,
      claimedCount: 312,
      valuePerReward: '10% discount',
      termsAndInstructions: 'Valid for 30 days from donation date. Max discount $20.',
      active: true,
      endDate: null,
    },
  ];

  for (const campaign of campaigns) {
    const sponsorDoc = sponsorDocs[campaign.sponsorIndex % sponsorDocs.length];
    const sponsorData = sponsorDoc.data();

    await db.collection('campaigns').add({
      sponsorId: sponsorDoc.id,
      sponsorName: sponsorData.organizationName,
      title: campaign.title,
      subtitle: campaign.subtitle,
      icon: campaign.icon,
      color: campaign.color,
      bg: campaign.bg,
      rewardType: campaign.rewardType,
      targetAudience: campaign.targetAudience,
      totalRewards: campaign.totalRewards,
      claimedCount: campaign.claimedCount,
      valuePerReward: campaign.valuePerReward,
      termsAndInstructions: campaign.termsAndInstructions,
      active: campaign.active,
      endDate: campaign.endDate ? Timestamp.fromDate(campaign.endDate) : null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`  Created campaign: ${campaign.title}`);
  }
  console.log('');
}

// ============================================
// Seed Blood Requests (matches BloodRequest interface)
// ============================================
async function seedBloodRequests() {
  console.log('Seeding blood requests...');

  // Get patient IDs
  const patientsSnapshot = await db.collection('patients').get();
  const patientDocs = patientsSnapshot.docs;

  if (patientDocs.length === 0) {
    console.log('  No patients found, skipping blood requests\n');
    return;
  }

  // Get hospital names
  const hospitalsSnapshot = await db.collection('hospitals').get();
  const hospitals = hospitalsSnapshot.docs.map(doc => doc.data());

  // UrgencyLevel: 'Standard' | 'High' | 'Critical'
  // RequestStatus: 'Searching' | 'Accepted' | 'Fulfilled' | 'Cancelled'
  const requests = [
    { patientIndex: 0, patientName: 'John Smith', bloodType: 'A+', urgency: 'High', hospitalIndex: 0, notes: 'Surgery scheduled for tomorrow', status: 'Searching', unitsNeeded: 2, unitsFulfilled: 0, donorsNotified: 15 },
    { patientIndex: 0, patientName: 'Mary Johnson', bloodType: 'O-', urgency: 'Critical', hospitalIndex: 1, notes: 'Emergency trauma case', status: 'Accepted', unitsNeeded: 4, unitsFulfilled: 1, donorsNotified: 25 },
    { patientIndex: 1, patientName: 'Robert Williams', bloodType: 'B+', urgency: 'Standard', hospitalIndex: 2, notes: 'Scheduled transfusion', status: 'Fulfilled', unitsNeeded: 1, unitsFulfilled: 1, donorsNotified: 8 },
    { patientIndex: 2, patientName: 'Emily Brown', bloodType: 'AB-', urgency: 'High', hospitalIndex: 3, notes: 'Cancer treatment', status: 'Searching', unitsNeeded: 3, unitsFulfilled: 0, donorsNotified: 12 },
  ];

  for (const request of requests) {
    const patientDoc = patientDocs[request.patientIndex % patientDocs.length];
    const hospital = hospitals[request.hospitalIndex % hospitals.length];

    await db.collection('bloodRequests').add({
      requesterId: patientDoc.id,
      patientName: request.patientName,
      bloodType: request.bloodType,
      urgency: request.urgency,
      hospital: hospital.name,
      location: hospital.location,
      address: hospital.address,
      notes: request.notes,
      status: request.status,
      unitsNeeded: request.unitsNeeded,
      unitsFulfilled: request.unitsFulfilled,
      donorsNotified: request.donorsNotified,
      acceptedDonorId: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    console.log(`  Created request: ${request.bloodType} for ${request.patientName} (${request.urgency})`);
  }
  console.log('');
}

// ============================================
// Seed Donations (matches Donation interface)
// ============================================
async function seedDonations() {
  console.log('Seeding donations...');

  // Get donor IDs
  const donorsSnapshot = await db.collection('donors').get();
  const donorDocs = donorsSnapshot.docs;

  if (donorDocs.length === 0) {
    console.log('  No donors found, skipping donations\n');
    return;
  }

  const hospitals = ['City General Hospital', 'Metro Medical Center', 'Community Blood Center'];
  const donationTypes = ['Whole Blood', 'Platelet', 'Plasma'];

  for (let i = 0; i < donorDocs.length; i++) {
    const donorDoc = donorDocs[i];
    const donorData = donorDoc.data();

    // Create 1-3 donations per donor
    const numDonations = Math.min(donorData.totalDonations || 1, 3);

    for (let j = 0; j < numDonations; j++) {
      const daysAgo = 90 + (j * 90); // Space out donations by 90 days
      const donationDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

      await db.collection('donations').add({
        donorId: donorDoc.id,
        requestId: null,
        type: donationTypes[j % donationTypes.length],
        location: hospitals[j % hospitals.length],
        date: Timestamp.fromDate(donationDate),
        pointsEarned: 50,
        verified: true,
        verifiedBy: 'admin',
        verifiedAt: Timestamp.fromDate(donationDate),
      });
    }

    console.log(`  Created ${numDonations} donation(s) for donor ${donorDoc.id}`);
  }
  console.log('');
}

// ============================================
// Seed Point Transactions (matches PointTransaction interface)
// ============================================
async function seedPointTransactions() {
  console.log('Seeding point transactions...');

  // Get donor IDs
  const donorsSnapshot = await db.collection('donors').get();
  const donorDocs = donorsSnapshot.docs;

  if (donorDocs.length === 0) {
    console.log('  No donors found, skipping point transactions\n');
    return;
  }

  // TransactionType: 'earn' | 'spend'
  for (const donorDoc of donorDocs) {
    const donorData = donorDoc.data();
    const points = donorData.points || 0;

    if (points > 0) {
      // Add earn transaction
      await db.collection('pointTransactions').add({
        donorId: donorDoc.id,
        type: 'earn',
        title: 'Blood Donation',
        location: 'City General Hospital',
        points: points,
        date: FieldValue.serverTimestamp(),
      });

      // Maybe add a spend transaction
      if (points >= 100) {
        await db.collection('pointTransactions').add({
          donorId: donorDoc.id,
          type: 'spend',
          title: 'Coffee Voucher Redemption',
          location: 'BloodLink Rewards',
          points: -100,
          date: FieldValue.serverTimestamp(),
        });
      }
    }
  }

  console.log(`  Created point transactions for ${donorDocs.length} donors\n`);
}

// ============================================
// Main Execution
// ============================================
async function main() {
  console.log('========================================');
  console.log('BloodLink Firestore Seed Script');
  console.log('Schema: src/types/index.ts');
  console.log('========================================\n');

  try {
    await clearFirestore();
    await createAdminUser();
    await seedHospitals();
    await seedRewards();
    await seedDonors();
    await seedPatients();
    await seedSponsors();
    await seedCampaigns();
    await seedBloodRequests();
    await seedDonations();
    await seedPointTransactions();

    console.log('========================================');
    console.log('✅ Seeding complete!');
    console.log('========================================');
    console.log('\nTest Accounts:');
    console.log('  Admin:   admin@bloodlink.com / BloodLink@Admin2024');
    console.log('  Donor:   donor1@test.com / TestDonor@123');
    console.log('  Patient: patient1@test.com / TestPatient@123');
    console.log('  Sponsor: sponsor1@test.com / TestSponsor@123');
    console.log('========================================');

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

main();
