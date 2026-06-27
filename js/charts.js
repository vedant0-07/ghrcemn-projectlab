/* ============================================================
   charts.js — Chart.js Initialization & Rendering
   GHRCEMN ETC Project Lab Dashboard
   ============================================================ */

'use strict';

// ── Chart Defaults ────────────────────────────────────────────
Chart.defaults.color = '#a0a0b8';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = "'Inter', sans-serif";

function baseChartOptions(yLabel = '', minimal = false) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: !minimal },
      tooltip: {
        backgroundColor: 'rgba(26,26,46,0.95)',
        borderColor: 'rgba(106,13,173,0.4)',
        borderWidth: 1,
        titleColor: '#fff',
        bodyColor: '#a0a0b8',
        padding: 10,
        cornerRadius: 8
      }
    },
    scales: {
      x: {
        ticks: {
          maxTicksLimit: minimal ? 4 : 8,
          maxRotation: 0,
          font: { size: minimal ? 9 : 11 }
        },
        grid: { color: 'rgba(255,255,255,0.04)' }
      },
      y: {
        ticks: { font: { size: minimal ? 9 : 11 } },
        grid: { color: 'rgba(255,255,255,0.06)' },
        title: yLabel ? { display: true, text: yLabel, font: { size: 11 } } : undefined
      }
    },
    elements: {
      line:  { tension: 0.4, borderWidth: 2 },
      point: { radius: minimal ? 0 : 3, hitRadius: 8, hoverRadius: 5 }
    },
    animation: { duration: minimal ? 400 : 600 }
  };
}

// ── Create Mini (card) Chart ──────────────────────────────────
function createMiniChart(canvasId, labels, values, color, type = 'line') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');

  // Destroy old chart if exists
  if (canvas._chartInstance) canvas._chartInstance.destroy();

  const cfg = {
    type: type === 'bar' ? 'bar' : 'line',
    data: {
      labels,
      datasets: [{
        data: values,
        borderColor: color.line,
        backgroundColor: type === 'bar' ? color.fill : color.fill,
        fill: true,
        label: 'Value'
      }]
    },
    options: {
      ...baseChartOptions('', true),
      plugins: {
        legend: { display: false },
        tooltip: { ...baseChartOptions().plugins.tooltip }
      }
    }
  };
  const chart = new Chart(ctx, cfg);
  canvas._chartInstance = chart;
  return chart;
}

// ── Create Full / Detail Chart ────────────────────────────────
function createDetailChart(canvasId, labels, values, fieldLabel, color, type = 'line') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  if (canvas._chartInstance) canvas._chartInstance.destroy();

  const isBar = type === 'bar';
  const chart = new Chart(ctx, {
    type: isBar ? 'bar' : 'line',
    data: {
      labels,
      datasets: [{
        label: fieldLabel,
        data: values,
        borderColor: color.line,
        backgroundColor: isBar ? color.fill : color.fill,
        fill: !isBar,
        pointBackgroundColor: color.line
      }]
    },
    options: baseChartOptions(fieldLabel)
  });
  canvas._chartInstance = chart;
  return chart;
}

// ── Update Chart Data ─────────────────────────────────────────
function updateChart(chart, labels, values) {
  if (!chart) return;
  chart.data.labels = labels;
  chart.data.datasets[0].data = values;
  chart.update('none'); // no animation on update for performance
}

// ── Toggle Chart Type ──────────────────────────────────────────
function switchChartType(canvasId, labels, values, fieldLabel, color, newType) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !canvas._chartInstance) return null;
  canvas._chartInstance.destroy();
  return createDetailChart(canvasId, labels, values, fieldLabel, color, newType);
}

// ── Build All Field Charts for Detail Page ─────────────────────
function buildDetailCharts(container, parsedData, channel, chartType = 'line') {
  container.innerHTML = '';
  const activeFields = parsedData.fields.filter(f => f.values.some(v => v !== null));

  if (!activeFields.length) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="fas fa-chart-line"></i></div><h3>No Numeric Data</h3><p>This channel has no numeric field data to display.</p></div>`;
    return;
  }

  activeFields.forEach((field, idx) => {
    const color   = getChartColor(idx);
    const label   = channel.fieldLabels?.[field.index - 1] || `Field ${field.index}`;
    const canvasId = `chart-field-${field.index}`;
    const wrapper  = document.createElement('div');
    wrapper.className = 'chart-wrapper';
    wrapper.innerHTML = `
      <div class="chart-header">
        <div class="chart-title"><i class="fas fa-wave-square"></i> ${label}</div>
        <div class="chart-controls">
          <button class="chart-type-btn ${chartType==='line'?'active':''}" data-type="line" data-canvas="${canvasId}">Line</button>
          <button class="chart-type-btn ${chartType==='bar'?'active':''}"  data-type="bar"  data-canvas="${canvasId}">Bar</button>
        </div>
      </div>
      <div class="chart-canvas-wrap" style="height:240px">
        <canvas id="${canvasId}"></canvas>
      </div>`;
    container.appendChild(wrapper);

    // init chart after DOM insert
    requestAnimationFrame(() => {
      createDetailChart(canvasId, parsedData.labels, field.values, label, color, chartType);
    });

    // Chart type toggle
    wrapper.addEventListener('click', e => {
      const btn = e.target.closest('.chart-type-btn');
      if (!btn) return;
      wrapper.querySelectorAll('.chart-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      switchChartType(canvasId, parsedData.labels, field.values, label, color, btn.dataset.type);
    });
  });
}
