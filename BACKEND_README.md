# BloodLink Backend - Firebase Implementation

## 🚀 Deployment Complete!

**Live URL:** https://blood-link-app-1345b.web.app

**Firebase Console:** https://console.firebase.google.com/project/blood-link-app-1345b/overview

## Test Admin Credentials

```
Email:    admin@bloodlink.com
Password: BloodLink@Admin2024
```

## Overview

This is the complete Firebase backend implementation for the BloodLink blood donation management system. It uses Firebase v9+ modular SDK with Firestore as the database and Firebase Authentication for user management.

## Key Features

### State-Based Routing (No Back Button Dependency)
- Routes are determined by authentication state, not browser history
- Automatic redirect to correct dashboard after login/refresh/rotation
- Manual navigation override for login/register from landing page
- Onboarding flow detection via Firestore flags

### Responsive Design
- Mobile-first approach with touch-friendly interactions
- Uses `min-h-[100dvh]` for proper mobile viewport handling
- Touch manipulation classes for better mobile UX
- Responsive breakpoints: mobile → tablet → desktop

### Cross-Device Consistency
- Session persistence (localStorage or sessionStorage)
- Auth state persists across page refresh and device rotation
- Same Firebase backend shared across all apps

## Architecture

```
src/
├── firebase/           # Firebase configuration and setup
│   ├── config.ts       # Firebase initialization
│   ├── collections.ts  # Firestore collection references
│   ├── security-rules.ts # Security rules reference
│   └── index.ts        # Firebase exports
├── services/           # Business logic services
│   ├── authService.ts  # Authentication operations
│   ├── donorService.ts # Donor-related operations
│   ├── requestService.ts # Blood request operations
│   ├── campaignService.ts # Sponsor campaign operations
│   ├── sponsorService.ts # Sponsor-specific operations
│   ├── adminService.ts # Admin operations
│   ├── seedService.ts  # Sample data seeding
│   └── index.ts        # Service exports
├── router/             # State-based routing
│   ├── AppRouter.tsx   # Route resolver based on auth state
│   └── index.ts        # Router exports
├── components/         # Reusable UI components
│   ├── LoginPage.tsx   # Login form
│   ├── RegisterPage.tsx # Role-based registration
│   ├── LoadingScreen.tsx # Loading state
│   ├── Onboarding.tsx  # Role-specific onboarding flows
│   └── index.ts        # Component exports
├── context/            # React Context providers
│   ├── AuthContext.tsx # Authentication context
│   └── index.ts        # Context exports
├── hooks/              # Custom React hooks
│   ├── useData.ts      # Data fetching hooks
│   └── index.ts        # Hook exports
├── types/              # TypeScript type definitions
│   └── index.ts        # All types and interfaces
└── utils/              # Utility functions
    ├── helpers.ts      # Helper functions
    └── index.ts        # Utils exports
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install firebase
```

### 2. Firebase Console Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or use existing: `blood-link-app-1345b`
3. Enable Authentication > Email/Password
4. Enable Firestore Database
5. Deploy security rules (see below)
6. Deploy indexes (see `firestore.indexes.json`)

### 3. Deploy Security Rules

Copy the rules from `src/firebase/security-rules.ts` to:
Firebase Console > Firestore Database > Rules

### 4. Deploy Indexes

```bash
firebase deploy --only firestore:indexes
```

Or manually create indexes via Firebase Console using `firestore.indexes.json`

## Data Schema

### Collections

| Collection | Description |
|------------|-------------|
| `users` | Base user profiles with role information |
| `donors` | Donor-specific profiles and stats |
| `patients` | Patient/requester profiles |
| `sponsors` | Sponsor/partner organization profiles |
| `bloodRequests` | Blood donation requests |
| `donations` | Donation records |
| `campaigns` | Sponsor reward campaigns |
| `rewards` | Marketplace reward items |
| `pointTransactions` | Donor point history |
| `hospitals` | Hospital/blood center directory |

### User Roles

- **donor**: Blood donors who can respond to requests
- **patient**: Patients/requesters who create blood requests
- **sponsor**: Organizations that create reward campaigns
- **admin**: System administrators with full access

### User Fields

Each user document includes:
- `isOnboardingComplete`: Boolean flag to track first-time users
- `isActive`: Boolean to enable/disable user accounts
- `lastLoginAt`: Timestamp of last login

## Test Admin Account

A test admin account is available for development:

```typescript
import { createTestAdmin, TEST_ADMIN_CREDENTIALS } from './src/services';

// Create test admin (run once)
await createTestAdmin();

// Test admin credentials
console.log(TEST_ADMIN_CREDENTIALS);
// {
//   email: 'admin@bloodlink.com',
//   password: 'BloodLink@Admin2024',
//   name: 'System Administrator',
//   phone: '+1-800-BLOOD-LINK'
// }
```

## Usage Examples

### Authentication with Session Persistence

```typescript
import { useAuth } from './src/hooks';

function LoginComponent() {
  const { signIn, loading, error, needsOnboarding, user } = useAuth();
  
  const handleLogin = async () => {
    try {
      // rememberMe = true keeps user logged in across sessions
      await signIn(email, password, rememberMe);
      
      // Check if user needs onboarding
      if (needsOnboarding) {
        // Redirect to onboarding flow
        navigate(`/${user.role}/onboarding`);
      } else {
        // Redirect to dashboard
        navigate(`/${user.role}/dashboard`);
      }
    } catch (err) {
      // Handle error
    }
  };
}
```

### Complete Onboarding

```typescript
import { useAuth } from './src/hooks';

function OnboardingComplete() {
  const { completeOnboarding, user } = useAuth();
  
  const handleFinish = async () => {
    await completeOnboarding();
    // User is now marked as onboarded
    navigate(`/${user.role}/dashboard`);
  };
}
```

### Register a Donor

```typescript
import { useAuth } from './src/hooks';

function RegisterDonor() {
  const { registerDonor } = useAuth();
  
  const handleRegister = async () => {
    await registerDonor({
      email: 'donor@example.com',
      password: 'securePassword123',
      name: 'John Doe',
      phone: '+1234567890',
      bloodType: 'O+',
      location: 'New York, NY',
    });
  };
}
```

### Create Blood Request

```typescript
import { createBloodRequest } from './src/services';

const newRequest = await createBloodRequest({
  requesterId: userId,
  patientName: 'Jane Doe',
  bloodType: 'A+',
  urgency: 'Critical',
  hospital: 'City General Hospital',
  location: 'New York, NY',
  address: '123 Main St',
  notes: 'Room 302',
});
```

### Respond to Request (Donor)

```typescript
import { respondToRequest } from './src/services';

const result = await respondToRequest(donorId, requestId);
if (result.success) {
  // Successfully responded
} else {
  // Handle error: result.message
}
```

### Create Campaign (Sponsor)

```typescript
import { createCampaign } from './src/services';

const campaign = await createCampaign({
  sponsorId: userId,
  sponsorName: 'Coffee Corp',
  title: 'Free Coffee for Donors',
  subtitle: 'Get a free coffee after donating',
  rewardType: 'Coffee / Food',
  targetAudience: 'All Donors',
  totalRewards: 100,
  valuePerReward: '$5.00',
});
```

### Admin: Verify Donor

```typescript
import { verifyDonor, getPendingDonors } from './src/services';

// Get pending donors
const pending = await getPendingDonors();

// Verify a donor
await verifyDonor(donorId);
```

### Admin: User Management

```typescript
import { getAllUsers, searchUsers, toggleUserActiveStatus } from './src/services';

// Get all users with pagination and filters
const result = await getAllUsers({
  role: 'donor',           // Filter by role
  isActive: true,          // Filter by active status
  searchQuery: 'john',     // Search by name/email
  limit: 25,               // Page size
});
console.log(result.users, result.hasMore);

// Search users
const users = await searchUsers('john@example.com', 'donor');

// Toggle user active status (enable/disable)
await toggleUserActiveStatus(userId, false); // Deactivate user
```

## Custom Hooks

### useAuth
Access authentication state and methods.

```typescript
const {
  user,              // Current user profile
  donorProfile,      // Donor-specific profile (if donor)
  loading,           // Loading state
  needsOnboarding,   // True if user needs to complete onboarding
  signIn,            // Sign in function (email, password, rememberMe)
  logOut,            // Log out function
  registerDonor,     // Register as donor
  completeOnboarding, // Mark onboarding complete
  // ... more methods
} = useAuth();
```

### useRequireAuth
Role-based route protection.

```typescript
const { user, loading, needsOnboarding, isAuthorized } = useRequireAuth(['admin']);

if (loading) return <Loading />;
if (!isAuthorized) return <Redirect to="/login" />;
if (needsOnboarding) return <Redirect to="/onboarding" />;
```

### useUsers (Admin)
Fetch and manage all users with pagination.

```typescript
const { users, loading, hasMore, loadMore, refetch } = useUsers({
  role: 'donor',
  isActive: true,
  searchQuery: 'john',
});
```

### useUserCounts (Admin)
Get user counts by role.

```typescript
const { counts, loading } = useUserCounts();
// counts = { donor: 150, patient: 75, sponsor: 12, admin: 3 }
```

### useUserSearch (Admin)
Search users by name or email.

```typescript
const { users, loading, search, clear } = useUserSearch();
await search('john', 'donor');
```

### useBloodRequests
Fetch and filter blood requests.

```typescript
const { requests, loading, error, refetch } = useBloodRequests({
  bloodType: 'O+',
  urgency: 'Critical',
});
```

### useCampaigns
Fetch active campaigns or sponsor's campaigns.

```typescript
// All active campaigns
const { campaigns } = useCampaigns();

// Sponsor's campaigns
const { campaigns } = useCampaigns(sponsorId);
```

### useDashboardStats
Fetch admin dashboard statistics.

```typescript
const { stats, loading } = useDashboardStats();
// stats.totalDonors, stats.activeRequests, etc.
```

## Business Rules Enforcement

### Blood Type Compatibility
The system enforces blood type compatibility when donors respond to requests:

```typescript
// src/types/index.ts
export const BLOOD_COMPATIBILITY: Record<BloodType, BloodType[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], // Universal
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  // ... etc
};
```

### Donor Eligibility
Donors can only respond to requests when:
1. They are verified and active
2. Blood type is compatible
3. All health criteria are met
4. Past the 56-day waiting period

### Donation Points
- Whole Blood: 500 points
- Platelet: 700 points
- Plasma: 600 points

### Donor Tiers
- Bronze: 0-4 donations
- Silver: 5-14 donations
- Gold: 15-24 donations
- Platinum: 25+ donations

## Security Rules Summary

| Collection | Read | Create | Update | Delete |
|------------|------|--------|--------|--------|
| users | Owner/Admin | Owner | Owner/Admin | Admin |
| donors | Owner/Admin/Patients(verified) | Owner | Owner/Admin | Admin |
| patients | Owner/Admin | Owner | Owner | Admin |
| sponsors | Owner/Admin/Donors(active) | Owner | Owner/Admin | Admin |
| bloodRequests | Various | Patient | Various | Admin |
| donations | Owner/Admin | Donor | Admin | Admin |
| campaigns | Authenticated(active)/Sponsor/Admin | Sponsor | Sponsor/Donor(claim)/Admin | Sponsor/Admin |
| rewards | Authenticated(active)/Admin | Admin | Admin | Admin |
| pointTransactions | Owner/Admin | Donor | Admin | Admin |
| hospitals | Authenticated | Admin | Admin | Admin |

## Environment Configuration

For production, update `src/firebase/config.ts` with production credentials:

```typescript
const firebaseConfig = {
  apiKey: "YOUR_PRODUCTION_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};
```

## PWA Support

The application is designed as a Progressive Web App (PWA). Key features:
- Mobile-responsive design
- Offline capability (with Firestore persistence)
- Push notifications ready (requires FCM setup)

To enable offline persistence:

```typescript
import { enableIndexedDbPersistence } from 'firebase/firestore';
import { db } from './src/firebase';

enableIndexedDbPersistence(db).catch((err) => {
  console.error('Persistence failed:', err);
});
```

## Troubleshooting

### Common Issues

1. **Permission Denied**: Ensure security rules are deployed correctly
2. **Index Required**: Deploy indexes using `firestore.indexes.json`
3. **Auth Errors**: Check Firebase Authentication is enabled
4. **CORS Issues**: Verify authorized domains in Firebase Console

### Debug Mode

Enable Firestore debug logging:

```typescript
import { setLogLevel } from 'firebase/firestore';
setLogLevel('debug');
```

## License

This backend implementation is part of the BloodLink project.
