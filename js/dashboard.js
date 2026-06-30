/* ============================================================
   dashboard.js — Dashboard Page Logic (Firestore-backed)
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

let allChannels = [];
let searchQuery = '';
let sortOrder   = 'newest';

// ── Render One Channel Card ───────────────────────────────────
function renderChannelCard(channel) {
  const card = document.createElement('div');
  card.className = 'channel-card animate-fade-in-up';
  card.dataset.id = channel.id;
  const accentColor = channel.accentColor || '#6a0dad';
  const statusClass = channel.status === 'error' ? 'badge-danger' : 'badge-success';

  card.innerHTML = `
    <div class="channel-card-accent" style="background:linear-gradient(90deg,${accentColor},#ff6b00)"></div>
    <div class="channel-card-header">
      <div>
        <div class="channel-card-title">${escHtml(channel.name)}</div>
        <div class="channel-card-desc">${escHtml(channel.description || 'No description')}</div>
      </div>
      <span class="badge ${statusClass}"><span class="live-dot"></span> ${channel.status === 'error' ? 'Error' : 'Active'}</span>
    </div>
    <div class="channel-card-meta">
      <span class="channel-meta-item"><i class="fas fa-broadcast-tower"></i> Ch: ${channel.channelId}</span>
      <span class="channel-meta-item"><i class="fas fa-layer-group"></i> ${channel.fieldCount} field${channel.fieldCount > 1 ? 's' : ''}</span>
      ${channel.batch ? `<span class="channel-meta-item"><i class="fas fa-users"></i> ${escHtml(channel.batch)}</span>` : ''}
      ${channel.addedByName ? `<span class="channel-meta-item"><i class="fas fa-user"></i> ${escHtml(channel.addedByName)}</span>` : ''}
    </div>
    <div class="channel-card-chart" id="chart-wrap-${channel.id}">
      <div class="chart-loading"><div class="spinner"></div><span class="text-muted text-sm">Fetching data…</span></div>
    </div>
    <div class="channel-card-footer">
      <div class="last-updated" id="updated-${channel.id}">
        <i class="fas fa-clock"></i> ${channel.lastFetch ? 'Updated recently' : 'Never fetched'}
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <div class="refresh-timer" title="Auto-refresh every ${channel.refreshInterval}s">
          <i class="fas fa-sync-alt" style="font-size:.7rem;color:var(--color-purple-light)"></i>
          <div class="refresh-bar-wrap"><div class="refresh-bar" style="--refresh-duration:${channel.refreshInterval}s"></div></div>
        </div>
      </div>
      <div class="channel-card-actions">
        <a href="channel-detail.html?id=${channel.id}" class="btn btn-primary btn-sm"><i class="fas fa-eye"></i> View</a>
        ${(isAdmin() || channel.addedBy === currentUser?.uid) ? `<button class="btn btn-danger btn-sm btn-icon delete-btn" data-id="${channel.id}" title="Delete"><i class="fas fa-trash"></i></button>` : ''}
      </div>
    </div>`;

  // Delete — only own project or admin can delete
  card.querySelector('.delete-btn').addEventListener('click', async e => {
    e.stopPropagation();
    if (!isLoggedIn()) { showToast('Please login to delete a project', 'error'); return; }
    const canDelete = isAdmin() || channel.addedBy === currentUser?.uid;
    if (!canDelete) { showToast('You can only delete your own projects', 'error'); return; }
    if (confirmAction(`Delete "${channel.name}"?`)) {
      try {
        refreshManager.stop(channel.id);
        await deleteChannel(channel.id);
        card.remove();
        updateStatsBar();
        showToast(`"${channel.name}" deleted`, 'info');
        checkEmptyState();
      } catch (err) { showToast(err.message, 'error'); }
    }
  });
  return card;
}

// ── Fetch & Render Mini Chart ─────────────────────────────────
async function fetchAndRenderCard(channelId) {
  const channel   = allChannels.find(c => c.id === channelId);
  if (!channel) return;
  const chartWrap = qs(`#chart-wrap-${channelId}`);
  const updatedEl = qs(`#updated-${channelId}`);

  try {
    const data   = await fetchFeeds(channel.channelId, channel.apiKey, 20);
    const parsed = parseFeeds(data.feeds, channel.fieldCount);
    const active = parsed.fields.find(f => f.values.some(v => v !== null));
    if (chartWrap && active) {
      chartWrap.innerHTML = `<canvas id="mini-chart-${channelId}" height="130"></canvas>`;
      const color = getChartColor(0);
      requestAnimationFrame(() => createMiniChart(`mini-chart-${channelId}`, parsed.labels, active.values, color, channel.chartType));
    } else if (chartWrap) {
      chartWrap.innerHTML = `<div class="chart-error"><i class="fas fa-database"></i><span>No numeric data</span></div>`;
    }
    await touchChannel(channelId);
    if (updatedEl) updatedEl.innerHTML = `<i class="fas fa-clock"></i> Just now`;
    const badge = qs(`.channel-card[data-id="${channelId}"] .badge`);
    if (badge) { badge.className = 'badge badge-success'; badge.innerHTML = `<span class="live-dot"></span> Active`; }
  } catch (err) {
    await markChannelError(channelId);
    if (chartWrap) chartWrap.innerHTML = `<div class="chart-error"><i class="fas fa-exclamation-triangle"></i><span>${err.message}</span></div>`;
    const badge = qs(`.channel-card[data-id="${channelId}"] .badge`);
    if (badge) { badge.className = 'badge badge-danger'; badge.innerHTML = `<i class="fas fa-times-circle"></i> Error`; }
  }
}

function getFilteredChannels() {
  let list = [...allChannels];
  if (searchQuery) { const q = searchQuery.toLowerCase(); list = list.filter(c => c.name.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q)); }
  if (sortOrder === 'newest') list.sort((a,b) => (b.addedAt?.seconds||0) - (a.addedAt?.seconds||0));
  if (sortOrder === 'oldest') list.sort((a,b) => (a.addedAt?.seconds||0) - (b.addedAt?.seconds||0));
  if (sortOrder === 'name')   list.sort((a,b) => a.name.localeCompare(b.name));
  return list;
}

function checkEmptyState(forceEmpty = false) {
  const empty = qs('#empty-state');
  const grid  = qs('#channels-grid');
  const has   = !forceEmpty && allChannels.length > 0;
  if (empty) empty.style.display = has ? 'none' : 'block';
  if (grid)  grid.style.display  = has ? 'grid'  : 'none';
}

async function renderDashboard() {
  const grid = qs('#channels-grid');
  if (!grid) return;
  refreshManager.stopAll();
  grid.innerHTML = '';
  const filtered = getFilteredChannels();
  checkEmptyState(filtered.length === 0);
  filtered.forEach(ch => {
    grid.appendChild(renderChannelCard(ch));
    refreshManager.start(ch.id, ch.refreshInterval, fetchAndRenderCard);
  });
  updateStatsBar();
}

async function initDashboard() {
  // Show loading
  const grid = qs('#channels-grid');
  if (grid) grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:3rem"><div class="spinner"></div></div>`;

  try {
    allChannels = await getAllChannels();
  } catch (e) {
    showToast('Failed to load channels: ' + e.message, 'error');
    allChannels = [];
  }

  const searchInput = qs('#search-channels');
  if (searchInput) { searchInput.addEventListener('input', debounce(e => { searchQuery = e.target.value.trim(); renderDashboard(); }, 300)); }
  const sortSelect = qs('#sort-channels');
  if (sortSelect)  { sortSelect.addEventListener('change', e => { sortOrder = e.target.value; renderDashboard(); }); }

  renderDashboard();
}
