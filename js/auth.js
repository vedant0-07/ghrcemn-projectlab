/* ============================================================
   auth.js — Authentication & Role Management
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

// ── Current User State ─────────────────────────────────────
let currentUser     = null;
let currentUserRole = null;
let currentUserData = null;

// ── Get User Profile + Role from Firestore ─────────────────
async function getUserRole(uid) {
  try {
    const doc = await db.collection('users').doc(uid).get();
    if (doc.exists) {
      currentUserData = doc.data();
      return doc.data().role || 'student';
    }
    return 'student';
  } catch (e) {
    console.error('Role fetch error:', e);
    return 'student';
  }
}

// ── Sign In ────────────────────────────────────────────────
async function signIn(email, password) {
  const cred = await auth.signInWithEmailAndPassword(email, password);
  currentUser = cred.user;
  currentUserRole = await getUserRole(cred.user.uid);
  return { user: cred.user, role: currentUserRole };
}

// ── Sign Out ───────────────────────────────────────────────
async function signOut() {
  await auth.signOut();
  currentUser     = null;
  currentUserRole = null;
  currentUserData = null;
  window.location.href = 'login.html';
}

// ── Get Current Auth State (promise — waits for resolution) ─
function waitForAuth() {
  return new Promise(resolve => {
    const unsub = auth.onAuthStateChanged(async user => {
      unsub();
      if (user) {
        currentUser     = user;
        currentUserRole = await getUserRole(user.uid);
      }
      resolve(user);
    });
  });
}

// ── Require Login (redirect if not) ────────────────────────
async function requireAuth() {
  const user = await waitForAuth();
  if (!user) {
    sessionStorage.setItem('redirectAfterLogin', window.location.href);
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

// ── Require Admin (redirect if not) ────────────────────────
async function requireAdmin() {
  const user = await requireAuth();
  if (!user) return null;
  if (currentUserRole !== 'admin') {
    showToast('Admin access required', 'error');
    setTimeout(() => window.location.href = 'dashboard.html', 1500);
    return null;
  }
  return user;
}

// ── Check if User is Admin / Logged In ────────────────────
function isAdmin()    { return currentUserRole === 'admin'; }
function isLoggedIn() { return !!currentUser; }

// ── Helper: Best display name ──────────────────────────────
// Shows: "Dr. Sanket Kasturiwala" or "John Doe" — never shows full email
function getDisplayName() {
  if (currentUserData?.name) return currentUserData.name;
  if (currentUser?.displayName) return currentUser.displayName;
  // Fall back to email prefix (before @), never the full email
  if (currentUser?.email) return currentUser.email.split('@')[0];
  return 'User';
}

// ── Update Navbar UI based on Auth (desktop + mobile) ─────
function updateNavbarAuth() {
  const name = currentUser ? getDisplayName() : null;
  const admin = isAdmin();

  // ── Desktop elements ───────────────────────────────────────
  const set = (id, show, text) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = show ? (el.tagName === 'SPAN' ? 'flex' : 'flex') : 'none';
    if (text !== undefined) el.textContent = text;
  };

  if (currentUser) {
    set('nav-login-btn',   false);
    set('nav-logout-btn',  true);
    set('nav-user-label',  true,  'Welcome, ' + name);
    set('nav-admin-link',  admin);
    set('nav-add-project', true);

    // ── Mobile elements ──────────────────────────────────────
    set('mob-login-btn',   false);
    set('mob-logout-btn',  true);
    set('mob-admin-link',  admin);
    set('mob-add-project', true);

    const mobLabel = document.getElementById('mob-user-label');
    if (mobLabel) {
      mobLabel.textContent = '👤 Welcome, ' + name;
      mobLabel.style.display = 'block';
    }

    // Update dashboard empty-state button dynamically
    const emptyLoginBtn = document.getElementById('empty-login-btn');
    if (emptyLoginBtn) {
      emptyLoginBtn.href = 'add-channel.html';
      emptyLoginBtn.innerHTML = '<i class="fas fa-plus"></i> Add First Project';
    }

    // Show/hide "Add New Project" header button on dashboard
    const dashAddBtn = document.getElementById('dash-add-btn');
    if (dashAddBtn) dashAddBtn.style.display = 'flex';

    // Show/hide "Clear All" (admin only)
    const clearAllBtn = document.getElementById('btn-clear-all');
    if (clearAllBtn) clearAllBtn.style.display = admin ? 'flex' : 'none';

  } else {
    set('nav-login-btn',   true);
    set('nav-logout-btn',  false);
    set('nav-user-label',  false);
    set('nav-admin-link',  false);
    set('nav-add-project', false);

    // Mobile
    set('mob-login-btn',   true);
    set('mob-logout-btn',  false);
    set('mob-admin-link',  false);
    set('mob-add-project', false);

    const mobLabel = document.getElementById('mob-user-label');
    if (mobLabel) mobLabel.style.display = 'none';

    // Hide "Add New Project" for visitors
    const dashAddBtn = document.getElementById('dash-add-btn');
    if (dashAddBtn) dashAddBtn.style.display = 'none';

    // Hide "Clear All" for visitors
    const clearAllBtn = document.getElementById('btn-clear-all');
    if (clearAllBtn) clearAllBtn.style.display = 'none';
  }
}

// ── Admin: Create Student Account (secondary app) ──────────
// Uses a secondary Firebase App instance so admin stays signed in
async function createStudentAccount(studentData) {
  const { name, email, password, sem, year, rollNo, regNo, batch } = studentData;

  // Get or create secondary Firebase app
  const secondaryApp = firebase.apps.find(a => a.name === 'Secondary') ||
    firebase.initializeApp(firebase.app().options, 'Secondary');
  const secondaryAuth = secondaryApp.auth();

  // Create Auth user via secondary instance (admin stays logged in)
  const cred = await secondaryAuth.createUserWithEmailAndPassword(email, password);
  const uid  = cred.user.uid;
  await secondaryAuth.signOut();

  // Save profile to Firestore
  await db.collection('users').doc(uid).set({
    name,
    email,
    sem:       sem || '',
    year:      year || '',
    rollNo:    rollNo || '',
    regNo:     regNo || '',
    batch:     batch || '',
    role:      'student',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });

  return { uid, name, email, password };
}

// ── Admin: Get All Students ─────────────────────────────────
async function getAllStudents() {
  const snap = await db.collection('users').where('role', '==', 'student').get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── Admin: Delete Student Firestore record ──────────────────
async function deleteStudent(uid) {
  await db.collection('users').doc(uid).delete();
}

// ── Global Auth State Listener ──────────────────────────────
// Fires on every page load. Updates navbar after role is fetched from Firestore.
auth.onAuthStateChanged(async user => {
  if (user) {
    currentUser = user;
    // Must await role fetch before updating navbar so name shows correctly
    currentUserRole = await getUserRole(user.uid);
  } else {
    currentUser     = null;
    currentUserRole = null;
    currentUserData = null;
  }
  updateNavbarAuth();
});
