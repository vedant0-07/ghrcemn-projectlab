/* ============================================================
   add-channel.js — Multi-Step Add Channel Form (Auth-guarded)
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

let currentStep  = 1;
const totalSteps = 4;
let formData     = {};

function goToStep(step) {
  if (step < 1 || step > totalSteps) return;
  qsa('.form-step').forEach(s => s.classList.remove('active'));
  qsa('.step-item').forEach((s, i) => {
    s.classList.remove('active', 'done');
    if (i + 1 < step)  s.classList.add('done');
    if (i + 1 === step) s.classList.add('active');
  });
  const activeStep = qs(`#step-${step}`);
  if (activeStep) activeStep.classList.add('active');
  const fill = qs('#step-progress-fill');
  if (fill) fill.style.width = `${((step-1)/(totalSteps-1))*100}%`;
  currentStep = step;
  updateNavButtons();
  if (step === 3) buildFieldLabelInputs();
  if (step === 4) buildPreview();
}

function updateNavButtons() {
  const prevBtn   = qs('#btn-prev');
  const nextBtn   = qs('#btn-next');
  const submitBtn = qs('#btn-submit');
  if (prevBtn)   prevBtn.style.display   = currentStep === 1 ? 'none' : 'flex';
  if (nextBtn)   nextBtn.style.display   = currentStep === totalSteps ? 'none' : 'flex';
  if (submitBtn) submitBtn.style.display = currentStep === totalSteps ? 'flex' : 'none';
}

function validateStep(step) {
  let valid = true;
  qsa(`#step-${step} [required]`).forEach(input => {
    const err = input.closest('.form-group')?.querySelector('.form-error-msg');
    if (!input.value.trim()) { input.classList.add('error'); if (err) err.classList.add('show'); valid = false; }
    else { input.classList.remove('error'); if (err) err.classList.remove('show'); }
  });
  if (step === 2) {
    const chId = qs('#channel-id');
    if (chId && chId.value && isNaN(chId.value)) { chId.classList.add('error'); showToast('Channel ID must be numeric', 'error'); valid = false; }
  }
  return valid;
}

function collectStep(step) {
  if (step === 1) { formData.name = qs('#project-name')?.value?.trim(); formData.description = qs('#project-desc')?.value?.trim(); formData.batch = qs('#project-batch')?.value?.trim(); }
  if (step === 2) { formData.channelId = qs('#channel-id')?.value?.trim(); formData.apiKey = qs('#api-key')?.value?.trim(); formData.fieldCount = parseInt(qs('#field-count')?.value)||1; formData.refreshInterval = parseInt(qs('#refresh-interval')?.value)||15; }
  if (step === 3) { formData.fieldLabels = qsa('.field-label-input').map(i => i.value.trim()||i.placeholder); formData.chartType = qs('#chart-type')?.value||'line'; formData.accentColor = qs('.color-option.selected')?.dataset?.color||'#6a0dad'; }
}

function buildFieldLabelInputs() {
  const list  = qs('#field-labels-list');
  const count = parseInt(qs('#field-count')?.value)||1;
  if (!list) return;
  list.innerHTML = '';
  for (let i = 1; i <= count; i++) {
    const row = document.createElement('div');
    row.className = 'field-label-row';
    row.innerHTML = `<div class="field-num">${i}</div><input type="text" class="field-label-input" placeholder="Field ${i} Label" value="${escHtml(formData.fieldLabels?.[i-1]||'')}">`;
    list.appendChild(row);
  }
}

function buildPreview() {
  collectStep(3);
  const preview = qs('#preview-panel');
  if (!preview) return;
  preview.innerHTML = `
    <div class="preview-row"><span class="preview-key">Project Name</span><span class="preview-value">${escHtml(formData.name)}</span></div>
    <div class="preview-row"><span class="preview-key">Description</span><span class="preview-value">${escHtml(formData.description||'—')}</span></div>
    <div class="preview-row"><span class="preview-key">Batch</span><span class="preview-value">${escHtml(formData.batch||'—')}</span></div>
    <div class="preview-row"><span class="preview-key">Channel ID</span><span class="preview-value">${escHtml(formData.channelId)}</span></div>
    <div class="preview-row"><span class="preview-key">API Key</span><span class="preview-value">${maskKey(formData.apiKey)}</span></div>
    <div class="preview-row"><span class="preview-key">Field Count</span><span class="preview-value">${formData.fieldCount}</span></div>
    <div class="preview-row"><span class="preview-key">Field Labels</span><span class="preview-value">${(formData.fieldLabels||[]).join(', ')||'—'}</span></div>
    <div class="preview-row"><span class="preview-key">Chart Type</span><span class="preview-value">${formData.chartType}</span></div>
    <div class="preview-row"><span class="preview-key">Refresh</span><span class="preview-value">Every ${formData.refreshInterval}s</span></div>`;
}

async function runTestFetch() {
  const area = qs('#test-fetch-area');
  if (!area) return;
  area.innerHTML = `<div class="spinner"></div>`;
  area.style.display = 'flex';
  const result = await testConnection(formData.channelId, formData.apiKey);
  if (result.ok) {
    const feed = result.data.feeds?.[result.data.feeds.length-1];
    const fields = Object.keys(feed||{}).filter(k=>k.startsWith('field')).map(k=>`${k}: ${feed[k]}`).join(', ');
    area.innerHTML = `<div class="test-fetch-success"><i class="fas fa-check-circle"></i> Connection successful! Latest: ${fields||'(empty)'}</div>`;
  } else {
    area.innerHTML = `<div class="test-fetch-error"><i class="fas fa-times-circle"></i> ${escHtml(result.error)}</div>`;
  }
}

function initColorPicker() {
  qsa('.color-option').forEach(opt => {
    opt.addEventListener('click', () => { qsa('.color-option').forEach(o => o.classList.remove('selected')); opt.classList.add('selected'); });
  });
  qs('.color-option')?.classList.add('selected');
}

async function submitChannel() {
  const btn = qs('#btn-submit');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving…';
  try {
    await saveChannel({ ...formData });
    showToast(`"${formData.name}" added successfully!`, 'success');
    setTimeout(() => window.location.href = 'dashboard.html', 1000);
  } catch (err) {
    showToast('Failed to save: ' + err.message, 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-save"></i> Save Channel';
  }
}

async function initAddChannel() {
  // Auth guard — must be logged in
  const user = await waitForAuth();
  if (!user) {
    showToast('⚠️ Please login to add a project', 'error');
    sessionStorage.setItem('redirectAfterLogin', window.location.href);
    setTimeout(() => window.location.href = 'login.html', 1800);
    return;
  }

  goToStep(1);
  initColorPicker();

  qs('#btn-next')?.addEventListener('click', () => { if (!validateStep(currentStep)) return; collectStep(currentStep); goToStep(currentStep+1); });
  qs('#btn-prev')?.addEventListener('click', () => goToStep(currentStep-1));
  qs('#btn-submit')?.addEventListener('click', () => { if (!validateStep(currentStep)) return; submitChannel(); });
  qs('#btn-test-fetch')?.addEventListener('click', runTestFetch);

  qsa('.form-input,.form-select,.form-textarea').forEach(inp => {
    inp.addEventListener('input', () => { inp.classList.remove('error'); inp.closest('.form-group')?.querySelector('.form-error-msg')?.classList.remove('show'); });
  });
}
