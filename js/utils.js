/* ============================================================
   utils.js — Helper / Utility Functions
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

// ── UUID Generator (no library) ──────────────────────────────
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// ── Time Formatting ──────────────────────────────────────────
function formatTimestamp(isoString) {
  if (!isoString) return 'N/A';
  const d = new Date(isoString);
  if (isNaN(d)) return 'Invalid date';
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });
}

function timeAgo(isoString) {
  if (!isoString) return 'Never';
  const diff = Date.now() - new Date(isoString).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  const day = Math.floor(h / 24);
  return `${day}d ago`;
}

function formatChartTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

// ── Number Formatting ────────────────────────────────────────
function formatValue(val) {
  const n = parseFloat(val);
  if (isNaN(n)) return val ?? '--';
  if (Math.abs(n) >= 1000) return n.toLocaleString('en-IN', { maximumFractionDigits: 1 });
  return n % 1 === 0 ? n.toString() : n.toFixed(2);
}

function calcStats(values) {
  const nums = values.map(Number).filter(v => !isNaN(v));
  if (!nums.length) return { min: '--', max: '--', avg: '--', latest: '--' };
  return {
    latest: formatValue(nums[nums.length - 1]),
    min:    formatValue(Math.min(...nums)),
    max:    formatValue(Math.max(...nums)),
    avg:    formatValue(nums.reduce((a, b) => a + b, 0) / nums.length)
  };
}

// ── DOM Helpers ──────────────────────────────────────────────
function qs(selector, parent = document)  { return parent.querySelector(selector); }
function qsa(selector, parent = document) { return [...parent.querySelectorAll(selector)]; }

function el(tag, attrs = {}, ...children) {
  const elem = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') elem.className = v;
    else if (k === 'html') elem.innerHTML = v;
    else elem.setAttribute(k, v);
  });
  children.forEach(c => {
    if (typeof c === 'string') elem.appendChild(document.createTextNode(c));
    else if (c) elem.appendChild(c);
  });
  return elem;
}

function setHTML(selector, html, parent = document) {
  const node = parent.querySelector(selector);
  if (node) node.innerHTML = html;
}

// ── Toast Notification ───────────────────────────────────────
function showToast(message, type = 'info', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
  const colors = { success: '#4ade80', error: '#f87171', info: '#9b30ff' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}" style="color:${colors[type]}"></i> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), duration + 300);
}

// ── Local Storage Helpers ────────────────────────────────────
function safeJSON(str, fallback = null) {
  try { return JSON.parse(str); }
  catch { return fallback; }
}

// ── URL Params ───────────────────────────────────────────────
function getParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

// ── CSV Export ───────────────────────────────────────────────
function exportCSV(feeds, fieldLabels, channelName) {
  if (!feeds || !feeds.length) { showToast('No data to export', 'error'); return; }
  const headers = ['created_at', ...fieldLabels.map((l, i) => l || `Field ${i+1}`)];
  const rows = feeds.map(f => [
    f.created_at,
    ...fieldLabels.map((_, i) => f[`field${i+1}`] ?? '')
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${channelName.replace(/\s+/g,'-')}-data.csv`;
  a.click(); URL.revokeObjectURL(url);
  showToast('CSV exported successfully!', 'success');
}

// ── Debounce ─────────────────────────────────────────────────
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}

// ── Mask API Key ─────────────────────────────────────────────
function maskKey(key) {
  if (!key || key.length < 8) return '••••••••';
  return key.slice(0, 4) + '••••' + key.slice(-4);
}

// ── Color Palette for Charts ─────────────────────────────────
const CHART_COLORS = [
  { line: 'rgba(155,48,255,1)',  fill: 'rgba(155,48,255,0.12)' },
  { line: 'rgba(255,107,0,1)',   fill: 'rgba(255,107,0,0.12)'  },
  { line: 'rgba(74,222,128,1)',  fill: 'rgba(74,222,128,0.12)' },
  { line: 'rgba(96,165,250,1)',  fill: 'rgba(96,165,250,0.12)' },
  { line: 'rgba(251,191,36,1)', fill: 'rgba(251,191,36,0.12)'  },
  { line: 'rgba(248,113,113,1)', fill: 'rgba(248,113,113,0.12)'},
  { line: 'rgba(52,211,153,1)',  fill: 'rgba(52,211,153,0.12)' },
  { line: 'rgba(167,139,250,1)', fill: 'rgba(167,139,250,0.12)'},
];

function getChartColor(index) {
  return CHART_COLORS[index % CHART_COLORS.length];
}

// ── HTML Escape ───────────────────────────────────────────────
function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

