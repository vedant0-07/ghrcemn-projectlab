/* ============================================================
   thingspeak.js — ThingSpeak API Fetch & Auto-Refresh
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

const TS_BASE = 'https://api.thingspeak.com';

// ── Fetch Channel Feeds ───────────────────────────────────────
async function fetchFeeds(channelId, apiKey, results = 20) {
  const url = `${TS_BASE}/channels/${channelId}/feeds.json?api_key=${apiKey}&results=${results}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (res.status === 401) throw new Error('Invalid API key or private channel');
  if (res.status === 404) throw new Error('Channel not found');
  if (!res.ok)            throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  if (!data.feeds || !data.feeds.length) throw new Error('No data available for this channel');
  return data;
}

// ── Fetch Channel Info ────────────────────────────────────────
async function fetchChannelInfo(channelId, apiKey) {
  const url = `${TS_BASE}/channels/${channelId}.json?api_key=${apiKey}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (res.status === 401) throw new Error('Invalid API key');
  if (!res.ok)            throw new Error(`Info fetch failed: ${res.status}`);
  return await res.json();
}

// ── Test Connection ───────────────────────────────────────────
async function testConnection(channelId, apiKey) {
  try {
    const data = await fetchFeeds(channelId, apiKey, 1);
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

// ── Auto-Refresh Manager ──────────────────────────────────────
class RefreshManager {
  constructor() {
    this.timers = new Map(); // id → intervalId
  }

  /**
   * Start auto-refresh for a channel
   * @param {string} id  — channel uuid
   * @param {number} intervalSec
   * @param {Function} callback — async fn(id)
   */
  start(id, intervalSec, callback) {
    this.stop(id); // clear any existing
    const ms = (intervalSec || 15) * 1000;
    callback(id); // immediate first call
    const timer = setInterval(() => callback(id), ms);
    this.timers.set(id, timer);
  }

  stop(id) {
    if (this.timers.has(id)) {
      clearInterval(this.timers.get(id));
      this.timers.delete(id);
    }
  }

  stopAll() {
    this.timers.forEach((_, id) => this.stop(id));
  }

  isRunning(id) { return this.timers.has(id); }
}

// ── Global refresh manager instance ──────────────────────────
const refreshManager = new RefreshManager();

// ── Parse Feeds into per-field arrays ────────────────────────
function parseFeeds(feeds, fieldCount) {
  const labels = feeds.map(f => formatChartTime(f.created_at));
  const fields = [];
  for (let i = 1; i <= fieldCount; i++) {
    fields.push({
      index:  i,
      label:  `field${i}`,
      values: feeds.map(f => {
        const v = parseFloat(f[`field${i}`]);
        return isNaN(v) ? null : v;
      }),
      raw: feeds.map(f => f[`field${i}`])
    });
  }
  return { labels, fields };
}

// ── Detect active fields (has at least 1 non-null value) ─────
function getActiveFields(feeds, fieldCount) {
  const active = [];
  for (let i = 1; i <= fieldCount; i++) {
    const hasData = feeds.some(f => f[`field${i}`] !== null && f[`field${i}`] !== undefined && f[`field${i}`] !== '');
    if (hasData) active.push(i);
  }
  return active;
}
