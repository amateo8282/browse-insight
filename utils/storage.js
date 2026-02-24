// Browse Insight - chrome.storage wrapper

import { STORAGE_KEYS, DEFAULT_NOTIFICATION_SETTINGS } from './constants.js';

export async function get(key) {
  const result = await chrome.storage.local.get(key);
  return result[key];
}

export async function set(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

export async function remove(key) {
  await chrome.storage.local.remove(key);
}

export function getTodayKey() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${STORAGE_KEYS.DAILY_STATS_PREFIX}${yyyy}-${mm}-${dd}`;
}

export function getDateKey(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${STORAGE_KEYS.DAILY_STATS_PREFIX}${yyyy}-${mm}-${dd}`;
}

export async function getTodayStats() {
  const key = getTodayKey();
  const stats = await get(key);
  return stats || createEmptyStats();
}

export async function saveTodayStats(stats) {
  const key = getTodayKey();
  await set(key, stats);
}

export async function getStatsForDate(date) {
  const key = getDateKey(date);
  const stats = await get(key);
  return stats || createEmptyStats();
}

export async function getStatsForRange(startDate, endDate) {
  const results = [];
  const current = new Date(startDate);
  current.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  while (current <= end) {
    const key = getDateKey(current);
    const stats = await get(key);
    results.push({
      date: new Date(current),
      dateStr: key.replace(STORAGE_KEYS.DAILY_STATS_PREFIX, ''),
      stats: stats || createEmptyStats()
    });
    current.setDate(current.getDate() + 1);
  }
  return results;
}

export function createEmptyStats() {
  return {
    productive: 0,
    unproductive: 0,
    neutral: 0,
    topSites: [],
    hourly: {}
  };
}

export async function incrementVisit(category, domain) {
  const stats = await getTodayStats();
  stats[category] = (stats[category] || 0) + 1;

  const hour = new Date().getHours().toString();
  if (!stats.hourly) stats.hourly = {};
  if (category === 'productive') {
    stats.hourly[hour] = (stats.hourly[hour] || 0) + 1;
  }

  if (!stats.topSites) stats.topSites = [];
  const existing = stats.topSites.find(s => s.domain === domain);
  if (existing) {
    existing.visits += 1;
    existing.category = category;
  } else {
    stats.topSites.push({ domain, visits: 1, category });
  }
  stats.topSites.sort((a, b) => b.visits - a.visits);
  stats.topSites = stats.topSites.slice(0, 20);

  await saveTodayStats(stats);
  return stats;
}

export async function getCustomRules() {
  const rules = await get(STORAGE_KEYS.CUSTOM_RULES);
  return rules || { productive: [], unproductive: [] };
}

export async function saveCustomRules(rules) {
  await set(STORAGE_KEYS.CUSTOM_RULES, rules);
}

export async function getNotificationSettings() {
  const settings = await get(STORAGE_KEYS.NOTIFICATION_SETTINGS);
  return settings || { ...DEFAULT_NOTIFICATION_SETTINGS };
}

export async function saveNotificationSettings(settings) {
  await set(STORAGE_KEYS.NOTIFICATION_SETTINGS, settings);
}

export async function getTrackingState() {
  const state = await get(STORAGE_KEYS.TRACKING_STATE);
  return state || {
    currentDomain: null,
    category: null,
    startTime: null,
    unproductiveMinutes: 0
  };
}

export async function saveTrackingState(state) {
  await set(STORAGE_KEYS.TRACKING_STATE, state);
}
