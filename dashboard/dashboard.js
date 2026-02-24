// Browse Insight - Dashboard Logic (Reports & Charts)

import {
  getWeeklyData,
  getMonthlyData,
  getHourlyHeatmap,
  analyzeHistory,
  calculateProductivityScore
} from '../utils/history-analyzer.js';
import { COLORS } from '../utils/constants.js';

let trendChart = null;
let categoryChart = null;
let currentPeriod = 'week';

document.addEventListener('DOMContentLoaded', async () => {
  setupFilterButtons();
  setupNavigation();
  await loadDashboard('week');
});

function setupFilterButtons() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentPeriod = btn.dataset.period;
      await loadDashboard(currentPeriod);
    });
  });
}

function setupNavigation() {
  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
}

async function loadDashboard(period) {
  if (period === 'week') {
    await loadWeeklyView();
  } else {
    await loadMonthlyView();
  }
  await loadHeatmap();
  await loadTopSites(period === 'week' ? 7 : 30);
}

async function loadWeeklyView() {
  const data = await getWeeklyData();

  let totalProd = 0;
  let totalUnprod = 0;
  let bestDayIdx = 0;
  let bestDayScore = 0;

  data.forEach((day, i) => {
    totalProd += day.productive;
    totalUnprod += day.unproductive;
    const dayTotal = day.productive + day.unproductive + day.neutral;
    const dayScore = dayTotal > 0 ? (day.productive / dayTotal) * 100 : 0;
    if (dayScore > bestDayScore) {
      bestDayScore = dayScore;
      bestDayIdx = i;
    }
  });

  const totalAll = data.reduce((s, d) => s + d.total, 0);
  const avgScore = totalAll > 0 ? Math.round((totalProd / totalAll) * 100) : 0;

  document.getElementById('totalProductive').textContent = totalProd;
  document.getElementById('totalUnproductive').textContent = totalUnprod;
  document.getElementById('avgScore').textContent = avgScore;
  document.getElementById('bestDay').textContent = data[bestDayIdx]
    ? `${data[bestDayIdx].dayName}요일`
    : '-';

  renderTrendChart(
    data.map(d => `${d.dateStr.slice(5)} (${d.dayName})`),
    data.map(d => d.productive),
    data.map(d => d.unproductive)
  );

  const totals = { productive: totalProd, unproductive: totalUnprod, neutral: data.reduce((s, d) => s + d.neutral, 0) };
  renderCategoryChart(totals);
}

async function loadMonthlyView() {
  const data = await getMonthlyData();

  let totalProd = 0;
  let totalUnprod = 0;

  data.forEach(day => {
    totalProd += day.productive;
    totalUnprod += day.unproductive;
  });

  const totalAll = totalProd + totalUnprod;
  const avgScore = totalAll > 0 ? Math.round((totalProd / totalAll) * 100) : 0;

  document.getElementById('totalProductive').textContent = totalProd;
  document.getElementById('totalUnproductive').textContent = totalUnprod;
  document.getElementById('avgScore').textContent = avgScore;
  document.getElementById('bestDay').textContent = '-';

  renderTrendChart(
    data.map(d => d.dateStr.slice(5)),
    data.map(d => d.productive),
    data.map(d => d.unproductive)
  );

  const neutral = data.reduce((s, d) => s + (d.total - d.productive - d.unproductive), 0);
  renderCategoryChart({ productive: totalProd, unproductive: totalUnprod, neutral: Math.max(0, neutral) });
}

function renderTrendChart(labels, productiveData, unproductiveData) {
  const canvas = document.getElementById('trendChart');
  const ctx = canvas.getContext('2d');

  if (trendChart) trendChart.destroy();

  trendChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: '생산적',
          data: productiveData,
          backgroundColor: 'rgba(34, 197, 94, 0.7)',
          borderColor: '#22c55e',
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: '비생산적',
          data: unproductiveData,
          backgroundColor: 'rgba(239, 68, 68, 0.7)',
          borderColor: '#ef4444',
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: {
            color: '#94a3b8',
            font: { size: 12 },
            usePointStyle: true,
            pointStyleWidth: 8,
            padding: 16
          }
        }
      },
      scales: {
        x: {
          ticks: { color: '#64748b', font: { size: 11 } },
          grid: { color: 'rgba(51, 65, 85, 0.5)' }
        },
        y: {
          ticks: { color: '#64748b', font: { size: 11 } },
          grid: { color: 'rgba(51, 65, 85, 0.5)' },
          beginAtZero: true
        }
      }
    }
  });
}

function renderCategoryChart(totals) {
  const canvas = document.getElementById('categoryChart');
  const ctx = canvas.getContext('2d');

  if (categoryChart) categoryChart.destroy();

  const total = totals.productive + totals.unproductive + totals.neutral;

  if (total === 0) {
    categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['데이터 없음'],
        datasets: [{
          data: [1],
          backgroundColor: ['#334155'],
          borderWidth: 0
        }]
      },
      options: getDoughnutOptions()
    });
    return;
  }

  categoryChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['생산적', '비생산적', '중립'],
      datasets: [{
        data: [totals.productive, totals.unproductive, totals.neutral],
        backgroundColor: [COLORS.productive, COLORS.unproductive, COLORS.neutral],
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: getDoughnutOptions()
  });
}

function getDoughnutOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '60%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          font: { size: 12 },
          padding: 12,
          usePointStyle: true,
          pointStyleWidth: 8
        }
      }
    }
  };
}

async function loadHeatmap() {
  const daysBack = currentPeriod === 'week' ? 7 : 30;
  const heatmap = await getHourlyHeatmap(daysBack);
  const container = document.getElementById('heatmapContainer');

  const maxVal = Math.max(...Object.values(heatmap), 1);

  let html = '';
  for (let h = 0; h < 24; h++) {
    const val = heatmap[h] || 0;
    const level = getHeatLevel(val, maxVal);
    const label = `${h}시`;
    const tooltip = `${h}시: 생산적 활동 ${val}회`;
    html += `<div class="heatmap-cell heat-${level}" data-tooltip="${tooltip}">${label}</div>`;
  }

  container.innerHTML = html;
}

function getHeatLevel(val, max) {
  if (val === 0) return 0;
  const ratio = val / max;
  if (ratio <= 0.2) return 1;
  if (ratio <= 0.4) return 2;
  if (ratio <= 0.6) return 3;
  if (ratio <= 0.8) return 4;
  return 5;
}

async function loadTopSites(daysBack) {
  const stats = await analyzeHistory(daysBack);
  const body = document.getElementById('topSitesBody');

  if (!stats.topSites || stats.topSites.length === 0) {
    body.innerHTML = '<div class="table-row" style="justify-content: center; color: #64748b;">데이터가 없습니다</div>';
    return;
  }

  const top10 = stats.topSites.slice(0, 10);
  const categoryLabels = {
    productive: '생산적',
    unproductive: '비생산적',
    neutral: '중립'
  };

  body.innerHTML = top10.map((site, i) => `
    <div class="table-row">
      <span class="col-rank">${i + 1}</span>
      <span class="col-domain">${site.domain}</span>
      <span class="col-visits">${site.visits}</span>
      <span class="col-category">
        <span class="category-badge ${site.category}">${categoryLabels[site.category]}</span>
      </span>
    </div>
  `).join('');
}
