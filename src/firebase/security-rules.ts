// ============================================
// BloodLink - Firestore Security Rules
// Copy this to Firebase Console > Firestore > Rules
// ============================================

/*
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // ==========================================
    // Helper Functions
    // ==========================================
    
    // Check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Check if user is accessing their own document
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    // Get user role from users collection
    function getUserRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }
    
    // Check if user has specific role
    function hasRole(role) {
      return isAuthenticated() && getUserRole() == role;
    }
    
    // Check if user is admin
    function isAdmin() {
      return hasRole('admin');
    }
    
    // Check if user is donor
    function isDonor() {
      return hasRole('donor');
    }
    
    // Check if user is patient
    function isPatient() {
      return hasRole('patient');
    }
    
    // Check if user is sponsor
    function isSponsor() {
      return hasRole('sponsor');
    }
    
    // ==========================================
    // Users Collection
    // ==========================================
    match /users/{userId} {
      // Users can read their own profile
      // Admins can read all profiles
      allow read: if isOwner(userId) || isAdmin();
      
      // Users can only create their own profile during registration
      allow create: if isOwner(userId);
      
      // Users can update their own profile (except role)
      // Admins can update any profile
      allow update: if (isOwner(userId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role'])) 
                    || isAdmin();
      
      // Only admins can delete users
      allow delete: if isAdmin();
    }
    
    // ==========================================
    // Donors Collection
    // ==========================================
    match /donors/{donorId} {
      // Donors can read their own profile
      // Patients can read verified donors for searching
      // Admins can read all
      allow read: if isOwner(donorId) 
                  || isAdmin() 
                  || (isPatient() && resource.data.isVerified == true);
      
      // Donors can create their own profile during registration
      allow create: if isOwner(donorId) && isDonor();
      
      // Donors can update their own profile (certain fields)
      // Admins can update all fields (for verification)
      allow update: if (isOwner(donorId) && isDonor() 
                       && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['isVerified', 'status', 'reliabilityScore']))
                    || isAdmin();
      
      // Only admins can delete donor profiles
      allow delete: if isAdmin();
    }
    
    // ==========================================
    // Patients Collection
    // ==========================================
    match /patients/{patientId} {
      // Patients can read their own profile
      // Admins can read all
      allow read: if isOwner(patientId) || isAdmin();
      
      // Patients can create their own profile during registration
      allow create: if isOwner(patientId) && isPatient();
      
      // Patients can update their own profile
      allow update: if isOwner(patientId) && isPatient();
      
      // Only admins can delete patient profiles
      allow delete: if isAdmin();
    }
    
    // ==========================================
    // Sponsors Collection
    // ==========================================
    match /sponsors/{sponsorId} {
      // Sponsors can read their own profile
      // Admins can read all
      // Donors can read active sponsors for campaign display
      allow read: if isOwner(sponsorId) 
                  || isAdmin() 
                  || (isDonor() && resource.data.status == 'Active');
      
      // Sponsors can create their own profile during registration
      allow create: if isOwner(sponsorId) && isSponsor();
      
      // Sponsors can update their own profile (except tier)
      // Admins can update all
      allow update: if (isOwner(sponsorId) && isSponsor() 
                       && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['tier', 'status']))
                    || isAdmin();
      
      // Only admins can delete sponsor profiles
      allow delete: if isAdmin();
    }
    
    // ==========================================
    // Blood Requests Collection
    // ==========================================
    match /bloodRequests/{requestId} {
      // Patients can read their own requests
      // Donors can read active/searching requests
      // Admins can read all
      allow read: if isAdmin()
                  || (isPatient() && resource.data.requesterId == request.auth.uid)
                  || (isDonor() && resource.data.status == 'Searching');
      
      // Only patients can create requests
      allow create: if isPatient() 
                    && request.resource.data.requesterId == request.auth.uid;
      
      // Patients can update their own requests (cancel)
      // Donors can update to accept (status change)
      // Admins can update all
      allow update: if isAdmin()
                    || (isPatient() && resource.data.requesterId == request.auth.uid)
                    || (isDonor() && resource.data.status == 'Searching' 
                        && request.resource.data.status == 'Accepted');
      
      // Only admins can delete requests
      allow delete: if isAdmin();
    }
    
    // ==========================================
    // Donations Collection
    // ==========================================
    match /donations/{donationId} {
      // Donors can read their own donations
      // Admins can read all
      allow read: if isAdmin()
                  || (isDonor() && resource.data.donorId == request.auth.uid);
      
      // System creates donations (via donor actions)
      allow create: if isDonor() 
                    && request.resource.data.donorId == request.auth.uid;
      
      // Only admins can update (for verification)
      allow update: if isAdmin();
      
      // Only admins can delete
      allow delete: if isAdmin();
    }
    
    // ==========================================
    // Campaigns Collection
    // ==========================================
    match /campaigns/{campaignId} {
      // Everyone authenticated can read active campaigns
      // Sponsors can read their own campaigns
      // Admins can read all
      allow read: if isAuthenticated() && resource.data.active == true
                  || (isSponsor() && resource.data.sponsorId == request.auth.uid)
                  || isAdmin();
      
      // Sponsors can create campaigns
      allow create: if isSponsor() 
                    && request.resource.data.sponsorId == request.auth.uid;
      
      // Sponsors can update their own campaigns
      // Donors can increment claimedCount (claim rewards)
      // Admins can update all
      allow update: if isAdmin()
                    || (isSponsor() && resource.data.sponsorId == request.auth.uid)
                    || (isDonor() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['claimedCount', 'updatedAt']));
      
      // Only sponsors can delete their own campaigns, or admins
      allow delete: if (isSponsor() && resource.data.sponsorId == request.auth.uid)
                    || isAdmin();
    }
    
    // ==========================================
    // Rewards Collection (Marketplace)
    // ==========================================
    match /rewards/{rewardId} {
      // Anyone authenticated can read active rewards
      allow read: if isAuthenticated() && resource.data.active == true
                  || isAdmin();
      
      // Only admins can manage rewards
      allow create, update, delete: if isAdmin();
    }
    
    // ==========================================
    // Point Transactions Collection
    // ==========================================
    match /pointTransactions/{transactionId} {
      // Donors can read their own transactions
      // Admins can read all
      allow read: if isAdmin()
                  || (isDonor() && resource.data.donorId == request.auth.uid);
      
      // System creates transactions
      allow create: if isDonor() 
                    && request.resource.data.donorId == request.auth.uid;
      
      // No updates or deletes
      allow update, delete: if isAdmin();
    }
    
    // ==========================================
    // Hospitals Collection
    // ==========================================
    match /hospitals/{hospitalId} {
      // Anyone authenticated can read hospitals
      allow read: if isAuthenticated();
      
      // Only admins can manage hospitals
      allow create, update, delete: if isAdmin();
    }
  }
}
*/

// Export as string for reference
export const firestoreRules = `
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper Functions
    function isAuthenticated() {
      return request.auth != null;
    }
    
    function isOwner(userId) {
      return request.auth.uid == userId;
    }
    
    function getUserRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }
    
    function hasRole(role) {
      return isAuthenticated() && getUserRole() == role;
    }
    
    function isAdmin() {
      return hasRole('admin');
    }
    
    function isDonor() {
      return hasRole('donor');
    }
    
    function isPatient() {
      return hasRole('patient');
    }
    
    function isSponsor() {
      return hasRole('sponsor');
    }
    
    // Users Collection
    match /users/{userId} {
      allow read: if isOwner(userId) || isAdmin();
      allow create: if isOwner(userId);
      allow update: if (isOwner(userId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role'])) || isAdmin();
      allow delete: if isAdmin();
    }
    
    // Donors Collection
    match /donors/{donorId} {
      allow read: if isOwner(donorId) || isAdmin() || (isPatient() && resource.data.isVerified == true);
      allow create: if isOwner(donorId);
      allow update: if (isOwner(donorId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['isVerified', 'status', 'reliabilityScore'])) || isAdmin();
      allow delete: if isAdmin();
    }
    
    // Patients Collection
    match /patients/{patientId} {
      allow read: if isOwner(patientId) || isAdmin();
      allow create: if isOwner(patientId);
      allow update: if isOwner(patientId);
      allow delete: if isAdmin();
    }
    
    // Sponsors Collection
    match /sponsors/{sponsorId} {
      allow read: if isOwner(sponsorId) || isAdmin() || (isDonor() && resource.data.status == 'Active');
      allow create: if isOwner(sponsorId);
      allow update: if (isOwner(sponsorId) && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['tier', 'status'])) || isAdmin();
      allow delete: if isAdmin();
    }
    
    // Blood Requests Collection
    match /bloodRequests/{requestId} {
      allow read: if isAdmin() || (isPatient() && resource.data.requesterId == request.auth.uid) || (isDonor() && resource.data.status == 'Searching');
      allow create: if isPatient() && request.resource.data.requesterId == request.auth.uid;
      allow update: if isAdmin() || (isPatient() && resource.data.requesterId == request.auth.uid) || (isDonor() && resource.data.status == 'Searching' && request.resource.data.status == 'Accepted');
      allow delete: if isAdmin();
    }
    
    // Donations Collection
    match /donations/{donationId} {
      allow read: if isAdmin() || (isDonor() && resource.data.donorId == request.auth.uid);
      allow create: if isDonor() && request.resource.data.donorId == request.auth.uid;
      allow update: if isAdmin();
      allow delete: if isAdmin();
    }
    
    // Campaigns Collection
    match /campaigns/{campaignId} {
      allow read: if (isAuthenticated() && resource.data.active == true) || (isSponsor() && resource.data.sponsorId == request.auth.uid) || isAdmin();
      allow create: if isSponsor() && request.resource.data.sponsorId == request.auth.uid;
      allow update: if isAdmin() || (isSponsor() && resource.data.sponsorId == request.auth.uid) || (isDonor() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['claimedCount', 'updatedAt']));
      allow delete: if (isSponsor() && resource.data.sponsorId == request.auth.uid) || isAdmin();
    }
    
    // Rewards Collection
    match /rewards/{rewardId} {
      allow read: if (isAuthenticated() && resource.data.active == true) || isAdmin();
      allow create, update, delete: if isAdmin();
    }
    
    // Point Transactions Collection
    match /pointTransactions/{transactionId} {
      allow read: if isAdmin() || (isDonor() && resource.data.donorId == request.auth.uid);
      allow create: if isDonor() && request.resource.data.donorId == request.auth.uid;
      allow update, delete: if isAdmin();
    }
    
    // Hospitals Collection
    match /hospitals/{hospitalId} {
      allow read: if isAuthenticated();
      allow create, update, delete: if isAdmin();
    }
  }
}
`;
