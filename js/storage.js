/* ============================================================
   storage.js — Firestore CRUD for Channels
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

const CHANNELS_COL = 'channels';

// ── Wait for auth then query (fixes "Missing permissions") ────
async function waitForAuthAndGet(queryFn) {
  // If user is already resolved, run immediately
  if (auth.currentUser) return queryFn();
  // Otherwise wait for auth state to resolve (max 5s)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(queryFn()), 5000);
    const unsub = auth.onAuthStateChanged(user => {
      clearTimeout(timer);
      unsub();
      resolve(queryFn());
    });
  });
}

// ── Get All Channels (public — no login required to view) ────
async function getAllChannels() {
  return waitForAuthAndGet(async () => {
    try {
      const snap = await db.collection(CHANNELS_COL).orderBy('addedAt', 'desc').get();
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn('getAllChannels error:', e.message);
      return [];
    }
  });
}

// ── Get One Channel (public — no login required to view) ─────
async function getChannelById(id) {
  return waitForAuthAndGet(async () => {
    try {
      const doc = await db.collection(CHANNELS_COL).doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    } catch (e) {
      console.warn('getChannelById error:', e.message);
      return null;
    }
  });
}

// ── Save (Add) Channel ────────────────────────────────────────
async function saveChannel(channelData) {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be logged in to add a project.');
  const data = {
    name:            channelData.name || 'Unnamed Project',
    description:     channelData.description || '',
    channelId:       channelData.channelId || '',
    apiKey:          channelData.apiKey || '',
    fieldCount:      channelData.fieldCount || 1,
    fieldLabels:     channelData.fieldLabels || [],
    chartType:       channelData.chartType || 'line',
    refreshInterval: channelData.refreshInterval || 15,
    accentColor:     channelData.accentColor || '#6a0dad',
    batch:           channelData.batch || '',
    addedBy:         user.uid,
    addedByName:     currentUserData?.name || user.displayName || user.email || 'Unknown',
    addedAt:         firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt:       firebase.firestore.FieldValue.serverTimestamp(),
    status:          'active'
  };
  const ref = await db.collection(CHANNELS_COL).add(data);
  return { id: ref.id, ...data };
}

// ── Update Channel ────────────────────────────────────────────
async function updateChannel(id, updates) {
  updates.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
  await db.collection(CHANNELS_COL).doc(id).update(updates);
  return getChannelById(id);
}

// ── Delete Channel ─────────────────────────────────────────────
async function deleteChannel(id) {
  await db.collection(CHANNELS_COL).doc(id).delete();
}

// ── Mark Last Fetch ────────────────────────────────────────────
async function touchChannel(id) {
  try {
    await db.collection(CHANNELS_COL).doc(id).update({
      lastFetch: firebase.firestore.FieldValue.serverTimestamp(),
      status: 'active'
    });
  } catch { /* non-critical */ }
}

// ── Mark Error ─────────────────────────────────────────────────
async function markChannelError(id) {
  try {
    await db.collection(CHANNELS_COL).doc(id).update({ status: 'error' });
  } catch { /* non-critical */ }
}

// ── Export All as JSON ─────────────────────────────────────────
async function exportAllChannels() {
  const data = await getAllChannels();
  if (!data.length) { showToast('No channels to export', 'error'); return; }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = 'ghrcemn-channels.json'; a.click();
  URL.revokeObjectURL(url);
  showToast('Channels exported!', 'success');
}

// ── Stats ──────────────────────────────────────────────────────
async function getStats() {
  const channels = await getAllChannels();
  return {
    total:  channels.length,
    active: channels.filter(c => c.status === 'active').length,
    error:  channels.filter(c => c.status === 'error').length,
    fields: channels.reduce((sum, c) => sum + (c.fieldCount || 0), 0)
  };
}

// ── Update Stats Bar ───────────────────────────────────────────
async function updateStatsBar() {
  try {
    const stats = await getStats();
    const map = {
      '#stat-total':  stats.total,
      '#stat-active': stats.active,
      '#stat-fields': stats.fields,
      '#stat-error':  stats.error
    };
    Object.entries(map).forEach(([sel, val]) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = val;
    });
  } catch { /* ignore stats errors silently */ }
}
