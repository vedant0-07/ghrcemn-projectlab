/* ============================================================
   channel-detail.js — Individual Channel Detail (Firestore-backed)
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

let detailChannel = null;
let currentResults = 10;
let currentChartType = 'line';
let detailRefreshTimer = null;
let detailCountdown = 15;

// ── Init Page ──────────────────────────────────────────────────
async function initChannelDetail() {
  const params = new URLSearchParams(window.location.search);
  const channelId = params.get('id');
  if (!channelId) { showError('No channel ID provided.'); return; }

  // Load channel from Firestore
  const loadingEl = qs('#detail-loading');
  if (loadingEl) loadingEl.style.display = 'flex';

  try {
    detailChannel = await getChannelById(channelId);
  } catch (e) {
    showError('Failed to load channel: ' + e.message); return;
  }

  if (loadingEl) loadingEl.style.display = 'none';
  if (!detailChannel) { showError('Channel not found.'); return; }

  // Populate header
  setEl('#channel-detail-title',  detailChannel.name);
  setEl('#channel-detail-title-h', detailChannel.name);
  setEl('#channel-detail-desc',   detailChannel.description || 'No description');
  setEl('#channel-detail-id',     detailChannel.channelId);
  setEl('#channel-detail-fields', `${detailChannel.fieldCount} field${detailChannel.fieldCount > 1 ? 's' : ''}`);
  setEl('#channel-detail-batch',  detailChannel.batch || '—');

  // Check edit/delete permissions
  const canEdit = isLoggedIn() && (isAdmin() || detailChannel.addedBy === currentUser?.uid);
  qs('#btn-edit-channel')?.style.setProperty('display', canEdit ? 'flex' : 'none');
  qs('#btn-delete-channel')?.style.setProperty('display', canEdit ? 'flex' : 'none');

  // Controls
  setupRangeButtons();
  setupChartTypeButtons();
  setupEditPanel();
  setupDeleteButton();
  setupExportButton();
  setupAutoRefresh();

  // Initial fetch
  await fetchAndRenderDetail();
  startAutoRefresh();
}

function showError(msg) {
  const errEl = qs('#detail-error');
  if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
  const loadingEl = qs('#detail-loading');
  if (loadingEl) loadingEl.style.display = 'none';
}

function setEl(sel, text) {
  const el = qs(sel);
  if (el) el.textContent = text;
}

// ── Fetch & Render Charts + Stats ────────────────────────────
async function fetchAndRenderDetail() {
  if (!detailChannel) return;
  const updatedBadge = qs('#last-updated-badge');

  try {
    const data   = await fetchFeeds(detailChannel.channelId, detailChannel.apiKey, currentResults);
    const parsed = parseFeeds(data.feeds, detailChannel.fieldCount);

    // Field stat cards
    renderFieldStats(parsed);

    // Charts
    renderDetailCharts(parsed);

    if (updatedBadge) updatedBadge.textContent = new Date().toLocaleTimeString('en-IN');
    await touchChannel(detailChannel.id);
  } catch (err) {
    showToast('Fetch error: ' + err.message, 'error');
    await markChannelError(detailChannel.id);
  }
}

// ── Field Stat Cards ──────────────────────────────────────────
function renderFieldStats(parsed) {
  const grid = qs('#field-stats-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const colors = ['purple', 'orange', 'green', 'blue'];
  parsed.fields.forEach((field, i) => {
    const nums = field.values.filter(v => v !== null);
    if (!nums.length) return;
    const latest = nums[nums.length - 1];
    const min = Math.min(...nums).toFixed(2);
    const max = Math.max(...nums).toFixed(2);
    const avg = (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2);
    const label = (detailChannel.fieldLabels?.[i]) || field.name;
    const colorClass = colors[i % colors.length];
    grid.innerHTML += `
      <div class="field-stat-card">
        <div class="field-stat-header">
          <div class="field-stat-icon ${colorClass}"><i class="fas fa-wave-square"></i></div>
          <div class="field-stat-label">${escHtml(label)}</div>
        </div>
        <div class="field-stat-value">${latest}</div>
        <div class="field-stat-meta">
          <span>Min: <strong>${min}</strong></span>
          <span>Max: <strong>${max}</strong></span>
          <span>Avg: <strong>${avg}</strong></span>
        </div>
      </div>`;
  });
}

// ── Detail Charts ─────────────────────────────────────────────
let detailChartInstances = {};

function renderDetailCharts(parsed) {
  const grid = qs('#detail-charts-grid');
  if (!grid) return;

  // ── REFRESH path: charts already exist — update data IN-PLACE ──
  // This prevents the layout jump / scroll glitch on every 15s refresh
  if (Object.keys(detailChartInstances).length > 0) {
    parsed.fields.forEach((field, i) => {
      const nums = field.values.filter(v => v !== null);
      if (!nums.length) return;
      const canvasId = `detail-chart-${i}`;
      const chart = detailChartInstances[canvasId];
      if (chart) {
        chart.data.labels = parsed.labels;
        chart.data.datasets[0].data = field.values;
        chart.update('none'); // instant, no animation, no layout shift
      }
    });
    return;
  }

  // ── FIRST LOAD path: build everything from scratch ──────────
  // Destroy any stale instances
  Object.values(detailChartInstances).forEach(c => { try { c.destroy(); } catch {} });
  detailChartInstances = {};
  grid.innerHTML = '';

  const activeFields = parsed.fields.filter(f => f.values.some(v => v !== null));
  if (!activeFields.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon"><i class="fas fa-chart-bar"></i></div><h3>No numeric data</h3><p>No valid numeric values found in this channel's feeds.</p></div>`;
    return;
  }

  activeFields.forEach((field, i) => {
    const label    = (detailChannel.fieldLabels?.[field.index - 1]) || `Field ${field.index}`;
    const canvasId = `detail-chart-${field.index - 1}`;
    const color    = getChartColor(i);

    const card = document.createElement('div');
    card.className = 'detail-chart-card';
    card.innerHTML = `
      <div class="detail-chart-header">
        <h4>${escHtml(label)}</h4>
        <span class="badge badge-purple">${field.values.filter(v => v !== null).length} pts</span>
      </div>
      <div style="position:relative; height:200px">
        <canvas id="${canvasId}"></canvas>
      </div>`;
    grid.appendChild(card);

    requestAnimationFrame(() => {
      const chart = createDetailChart(canvasId, parsed.labels, field.values, label, color, currentChartType);
      if (chart) detailChartInstances[canvasId] = chart;
    });
  });
}

// ── Range Buttons ─────────────────────────────────────────────
function setupRangeButtons() {
  qsa('.range-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      qsa('.range-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentResults = parseInt(btn.dataset.results);
      await fetchAndRenderDetail();
    });
  });
}

// ── Chart Type Buttons ────────────────────────────────────────
function setupChartTypeButtons() {
  qsa('.chart-type-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      qsa('.chart-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentChartType = btn.dataset.type;
      const data = await fetchFeeds(detailChannel.channelId, detailChannel.apiKey, currentResults);
      renderDetailCharts(parseFeeds(data.feeds, detailChannel.fieldCount));
    });
  });
}

// ── Edit Panel ────────────────────────────────────────────────
function setupEditPanel() {
  const editBtn  = qs('#btn-edit-channel');
  const panel    = qs('#edit-panel');
  const saveBtn  = qs('#btn-save-edit');
  const nameInp  = qs('#edit-name');
  const descInp  = qs('#edit-desc');

  if (!editBtn || !panel) return;
  editBtn.addEventListener('click', () => {
    const isOpen = panel.style.display !== 'none';
    panel.style.display = isOpen ? 'none' : 'block';
    if (!isOpen && detailChannel) {
      if (nameInp) nameInp.value = detailChannel.name || '';
      if (descInp) descInp.value = detailChannel.description || '';
      // Build field label inputs
      const fieldList = qs('#edit-field-labels');
      if (fieldList) {
        fieldList.innerHTML = '';
        for (let i = 0; i < (detailChannel.fieldCount || 1); i++) {
          const row = document.createElement('div');
          row.className = 'field-label-row';
          row.innerHTML = `<div class="field-num">${i+1}</div><input type="text" class="field-label-input" placeholder="Field ${i+1} Label" value="${escHtml(detailChannel.fieldLabels?.[i] || '')}">`;
          fieldList.appendChild(row);
        }
      }
    }
  });

  saveBtn?.addEventListener('click', async () => {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving…';
    const labels = qsa('.field-label-input').map((inp, i) => inp.value.trim() || `Field ${i+1}`);
    try {
      await updateChannel(detailChannel.id, {
        name:        nameInp?.value.trim() || detailChannel.name,
        description: descInp?.value.trim() || '',
        fieldLabels: labels
      });
      detailChannel = await getChannelById(detailChannel.id);
      setEl('#channel-detail-title',   detailChannel.name);
      setEl('#channel-detail-title-h', detailChannel.name);
      setEl('#channel-detail-desc',    detailChannel.description || '');
      panel.style.display = 'none';
      showToast('Channel updated!', 'success');
    } catch (e) { showToast(e.message, 'error'); }
    finally { saveBtn.disabled = false; saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes'; }
  });
}

// ── Delete Button ─────────────────────────────────────────────
function setupDeleteButton() {
  const btn = qs('#btn-delete-channel');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (!isLoggedIn()) { showToast('Please login first', 'error'); return; }
    if (!confirmAction(`Delete "${detailChannel.name}" permanently?`)) return;
    try {
      await deleteChannel(detailChannel.id);
      showToast('Channel deleted!', 'info');
      setTimeout(() => window.location.href = 'dashboard.html', 800);
    } catch (e) { showToast(e.message, 'error'); }
  });
}

// ── Export CSV ────────────────────────────────────────────────
function setupExportButton() {
  const btn = qs('#btn-export-csv');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    try {
      const data = await fetchFeeds(detailChannel.channelId, detailChannel.apiKey, 8000);
      const rows = [['Timestamp', ...Array.from({length: detailChannel.fieldCount}, (_, i) => detailChannel.fieldLabels?.[i] || `Field ${i+1}`)]];
      data.feeds.forEach(f => rows.push([f.created_at, ...Array.from({length: detailChannel.fieldCount}, (_, i) => f[`field${i+1}`] || '')]));
      const csv = rows.map(r => r.join(',')).join('\n');
      const blob = new Blob([csv], {type: 'text/csv'});
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = `${detailChannel.name.replace(/\s+/g,'-')}-data.csv`; a.click();
      URL.revokeObjectURL(url);
      showToast('CSV exported!', 'success');
    } catch (e) { showToast(e.message, 'error'); }
  });
}

// ── Auto Refresh ──────────────────────────────────────────────
function setupAutoRefresh() {
  const toggle = qs('#auto-refresh-toggle');
  if (!toggle) return;
  toggle.addEventListener('change', () => {
    if (toggle.checked) startAutoRefresh();
    else { clearInterval(detailRefreshTimer); detailRefreshTimer = null; }
  });
}

function startAutoRefresh() {
  const interval = (detailChannel?.refreshInterval || 15) * 1000;
  detailCountdown = detailChannel?.refreshInterval || 15;
  clearInterval(detailRefreshTimer);
  detailRefreshTimer = setInterval(async () => {
    detailCountdown--;
    const countEl = qs('#refresh-countdown');
    if (countEl) countEl.textContent = detailCountdown;
    if (detailCountdown <= 0) {
      detailCountdown = detailChannel?.refreshInterval || 15;
      await fetchAndRenderDetail();
    }
  }, 1000);
}
