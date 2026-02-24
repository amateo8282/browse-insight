// Browse Insight - History API analysis utility

import { extractDomain, classifySiteSync } from './classifier.js';
import { getCustomRules } from './storage.js';

export async function searchHistory(daysBack = 1, maxResults = 1000) {
  const startTime = new Date();
  startTime.setDate(startTime.getDate() - daysBack);
  startTime.setHours(0, 0, 0, 0);

  const items = await chrome.history.search({
    text: '',
    startTime: startTime.getTime(),
    maxResults
  });

  return items;
}

export async function analyzeHistory(daysBack = 1) {
  const items = await searchHistory(daysBack);
  const customRules = await getCustomRules();

  const summary = {
    productive: 0,
    unproductive: 0,
    neutral: 0,
    topSites: [],
    hourly: {}
  };

  const domainMap = {};

  for (const item of items) {
    if (!item.url) continue;
    const domain = extractDomain(item.url);
    if (!domain) continue;

    const category = classifySiteSync(item.url, customRules);
    summary[category] = (summary[category] || 0) + 1;

    if (!domainMap[domain]) {
      domainMap[domain] = { domain, visits: 0, category };
    }
    domainMap[domain].visits += 1;

    if (item.lastVisitTime) {
      const hour = new Date(item.lastVisitTime).getHours().toString();
      if (category === 'productive') {
        summary.hourly[hour] = (summary.hourly[hour] || 0) + 1;
      }
    }
  }

  summary.topSites = Object.values(domainMap)
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 20);

  return summary;
}

export async function getWeeklyData() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const items = await chrome.history.search({
      text: '',
      startTime: date.getTime(),
      endTime: nextDate.getTime(),
      maxResults: 5000
    });

    const customRules = await getCustomRules();
    let productive = 0;
    let unproductive = 0;
    let neutral = 0;

    for (const item of items) {
      if (!item.url) continue;
      const category = classifySiteSync(item.url, customRules);
      if (category === 'productive') productive++;
      else if (category === 'unproductive') unproductive++;
      else neutral++;
    }

    days.push({
      date,
      dateStr: formatDate(date),
      dayName: getDayName(date),
      productive,
      unproductive,
      neutral,
      total: productive + unproductive + neutral
    });
  }

  return days;
}

export async function getMonthlyData() {
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const items = await chrome.history.search({
      text: '',
      startTime: date.getTime(),
      endTime: nextDate.getTime(),
      maxResults: 5000
    });

    const customRules = await getCustomRules();
    let productive = 0;
    let unproductive = 0;

    for (const item of items) {
      if (!item.url) continue;
      const category = classifySiteSync(item.url, customRules);
      if (category === 'productive') productive++;
      else if (category === 'unproductive') unproductive++;
    }

    days.push({
      date,
      dateStr: formatDate(date),
      productive,
      unproductive,
      total: productive + unproductive
    });
  }

  return days;
}

export async function getHourlyHeatmap(daysBack = 7) {
  const heatmap = {};
  for (let h = 0; h < 24; h++) {
    heatmap[h] = 0;
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysBack);
  startDate.setHours(0, 0, 0, 0);

  const items = await chrome.history.search({
    text: '',
    startTime: startDate.getTime(),
    maxResults: 10000
  });

  const customRules = await getCustomRules();

  for (const item of items) {
    if (!item.url || !item.lastVisitTime) continue;
    const category = classifySiteSync(item.url, customRules);
    if (category === 'productive') {
      const hour = new Date(item.lastVisitTime).getHours();
      heatmap[hour] = (heatmap[hour] || 0) + 1;
    }
  }

  return heatmap;
}

export function calculateProductivityScore(stats) {
  const total = stats.productive + stats.unproductive + stats.neutral;
  if (total === 0) return 0;
  const score = Math.round((stats.productive / total) * 100);
  return Math.min(100, Math.max(0, score));
}

function formatDate(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getDayName(date) {
  const names = ['일', '월', '화', '수', '목', '금', '토'];
  return names[date.getDay()];
}
