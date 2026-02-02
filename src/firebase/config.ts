// ============================================
// BloodLink - Firebase Configuration
// Firebase v9+ Modular SDK
// ============================================

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, Firestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getAnalytics, Analytics, isSupported } from 'firebase/analytics';

// Firebase configuration - Test credentials (replace in production)
const firebaseConfig = {
  apiKey: "AIzaSyDyZHdtKOuIwJW4xG9ixzUHto7N0C8tdFg",
  authDomain: "blood-link-app-1345b.firebaseapp.com",
  projectId: "blood-link-app-1345b",
  storageBucket: "blood-link-app-1345b.firebasestorage.app",
  messagingSenderId: "69168414990",
  appId: "1:69168414990:web:41ab161accd4b8ce18575f",
  measurementId: "G-SRTR8SKT03"
};

// Initialize Firebase App (singleton pattern)
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let analytics: Analytics | null = null;

// Check if Firebase is already initialized
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize Auth
auth = getAuth(app);

// Initialize Firestore
db = getFirestore(app);

// Initialize Analytics (only in browser and if supported)
const initAnalytics = async () => {
  if (typeof window !== 'undefined') {
    const supported = await isSupported();
    if (supported) {
      analytics = getAnalytics(app);
    }
  }
};
initAnalytics();

// Connect to emulators in development (uncomment when using emulators)
// if (process.env.NODE_ENV === 'development') {
//   connectAuthEmulator(auth, 'http://localhost:9099');
//   connectFirestoreEmulator(db, 'localhost', 8080);
// }

export { app, auth, db, analytics };
export default app;
