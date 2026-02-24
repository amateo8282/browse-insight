// Browse Insight - Popup Logic

import { analyzeHistory, calculateProductivityScore } from '../utils/history-analyzer.js';
import { getTodayStats } from '../utils/storage.js';
import { COLORS } from '../utils/constants.js';

let donutChart = null;

document.addEventListener('DOMContentLoaded', async () => {
  setTodayDate();
  await loadDashboard();
  setupNavigation();
});

function setTodayDate() {
  const today = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
  document.getElementById('todayDate').textContent = today.toLocaleDateString('ko-KR', options);
}

async function loadDashboard() {
  // Try storage first, fall back to history analysis
  let stats = await getTodayStats();

  // If storage is empty, analyze from history
  if (stats.productive === 0 && stats.unproductive === 0 && stats.neutral === 0) {
    stats = await analyzeHistory(1);
  }

  const score = calculateProductivityScore(stats);

  updateScore(score);
  updateSummary(stats);
  renderDonutChart(stats);
  renderTopSites(stats.topSites || []);
}

function updateScore(score) {
  const scoreValue = document.getElementById('scoreValue');
  const scoreCircle = document.getElementById('scoreCircle');

  // Animate score number
  let current = 0;
  const step = Math.ceil(score / 30);
  const interval = setInterval(() => {
    current = Math.min(current + step, score);
    scoreValue.textContent = current;
    if (current >= score) clearInterval(interval);
  }, 30);

  // Animate ring
  const circumference = 2 * Math.PI * 52; // r=52
  const offset = circumference - (score / 100) * circumference;
  setTimeout(() => {
    scoreCircle.style.strokeDashoffset = offset;
    scoreCircle.style.stroke = getScoreColor(score);
  }, 100);
}

function getScoreColor(score) {
  if (score >= 70) return '#22c55e';
  if (score >= 40) return '#f59e0b';
  return '#ef4444';
}

function updateSummary(stats) {
  document.getElementById('productiveCount').textContent = stats.productive || 0;
  document.getElementById('unproductiveCount').textContent = stats.unproductive || 0;
  document.getElementById('neutralCount').textContent = stats.neutral || 0;
}

function renderDonutChart(stats) {
  const canvas = document.getElementById('donutChart');
  const ctx = canvas.getContext('2d');

  if (donutChart) {
    donutChart.destroy();
  }

  const total = (stats.productive || 0) + (stats.unproductive || 0) + (stats.neutral || 0);

  if (total === 0) {
    // Show empty state
    donutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['데이터 없음'],
        datasets: [{
          data: [1],
          backgroundColor: ['#334155'],
          borderWidth: 0
        }]
      },
      options: getChartOptions()
    });
    return;
  }

  donutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['생산적', '비생산적', '중립'],
      datasets: [{
        data: [stats.productive || 0, stats.unproductive || 0, stats.neutral || 0],
        backgroundColor: [COLORS.productive, COLORS.unproductive, COLORS.neutral],
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: getChartOptions()
  });
}

function getChartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          font: { size: 11 },
          padding: 12,
          usePointStyle: true,
          pointStyleWidth: 8
        }
      }
    }
  };
}

function renderTopSites(topSites) {
  const list = document.getElementById('topSitesList');

  if (!topSites || topSites.length === 0) {
    list.innerHTML = '<li class="empty-state">아직 방문 데이터가 없습니다</li>';
    return;
  }

  const top5 = topSites.slice(0, 5);
  list.innerHTML = top5.map((site, i) => `
    <li>
      <span class="site-rank">${i + 1}</span>
      <span class="site-domain">${site.domain}</span>
      <span class="site-visits">${site.visits}회</span>
      <span class="site-category ${site.category}"></span>
    </li>
  `).join('');
}

function setupNavigation() {
  document.getElementById('openDashboard').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html') });
  });

  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
}
