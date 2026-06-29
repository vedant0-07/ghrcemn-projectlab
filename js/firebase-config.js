/* ============================================================
   firebase-config.js — Firebase Project Configuration
   GHRCEMN ETC Project Lab Dashboard
   ============================================================
   HOW TO SET UP FIREBASE (One-time setup):
   ─────────────────────────────────────────────────────────────
   1. Go to https://console.firebase.google.com
   2. Click "Add project" → Name it "ghrcemn-projectlab" → Continue
   3. Disable Google Analytics (not needed) → Create project
   4. Click "Web" icon (</>) → Register app → name it "GHRCEMN Lab"
   5. Copy the firebaseConfig values below from Firebase Console
   6. In Firebase Console → Authentication → Sign-in method → Enable "Email/Password"
   7. In Firebase Console → Firestore Database → Create database → Start in test mode
   8. In Firebase Console → Authentication → Users → Add User:
        Email: kasturiwala.sanket@ghrcemn.raisoni.net  (use real email)
        Password: (set a strong password for Dr. Kasturiwala)
   9. Copy the UID of that user from Authentication → Users table
   10. In Firestore → Add Document → Collection: "users" → Document ID: (paste UID)
        Fields: { name: "Dr. Sanket Kasturiwala", role: "admin", email: "..." }
   11. Done! Replace the placeholder values below with your actual config.
   ============================================================ */

const firebaseConfig = {
  apiKey: "AIzaSyALkV6ZHe9IfkaLsKdqcZzv_meYEV2bbAE",
  authDomain: "ghrcemn-projectlab.firebaseapp.com",
  projectId: "ghrcemn-projectlab",
  storageBucket: "ghrcemn-projectlab.firebasestorage.app",
  messagingSenderId: "447327076392",
  appId: "1:447327076392:web:a1407993093197c7f1f51d"
};

// ── Initialize Firebase ──────────────────────────────────────
firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
const auth = firebase.auth();

/* ── Firestore Security Rules (paste in Firebase Console → Firestore → Rules) ──

  STEP: Go to Firebase Console → Firestore Database → Rules tab → Paste the rules below → Click "Publish"

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin() {
      return request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    function isLoggedIn() {
      return request.auth != null;
    }

    // Users: any logged-in user can read (needed for name lookup); admin manages
    match /users/{userId} {
      allow read:   if isLoggedIn();
      allow create: if isAdmin();
      allow update: if isAdmin() || request.auth.uid == userId;
      allow delete: if isAdmin();
    }

    // Channels: PUBLIC read (visitors can see projects/graphs without login)
    // Only logged-in users can create/edit/delete
    match /channels/{channelId} {
      allow read:   if true;          // ← public access for visitors
      allow create: if isLoggedIn();
      allow update: if isLoggedIn() &&
        (resource.data.addedBy == request.auth.uid || isAdmin());
      allow delete: if isLoggedIn() &&
        (resource.data.addedBy == request.auth.uid || isAdmin());
    }
  }
}

── End of Rules ──────────────────────────────────────────── */
