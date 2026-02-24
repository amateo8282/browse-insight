// Browse Insight - Background Service Worker

import { classifySite, extractDomain } from '../utils/classifier.js';
import {
  incrementVisit,
  getNotificationSettings,
  getTrackingState,
  saveTrackingState
} from '../utils/storage.js';
import { ALARM_NAME, ALARM_INTERVAL_MINUTES, CATEGORIES } from '../utils/constants.js';

// Track last processed URL to avoid duplicate counting
let lastProcessedUrl = null;

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: ALARM_INTERVAL_MINUTES
  });

  saveTrackingState({
    currentDomain: null,
    category: null,
    startTime: null,
    unproductiveMinutes: 0
  });
});

// Ensure alarm exists on startup
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: ALARM_INTERVAL_MINUTES
  });
});

// Track tab activation
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url) {
      await handleTabChange(tab.url);
    }
  } catch (e) {
    // Tab may have been closed
  }
});

// Track tab URL updates
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active && tab.url) {
    await handleTabChange(tab.url);
  }
});

async function handleTabChange(url) {
  if (!url || url.startsWith('chrome://') || url.startsWith('chrome-extension://') || url.startsWith('about:')) {
    return;
  }

  // Avoid processing the same URL repeatedly
  if (url === lastProcessedUrl) return;
  lastProcessedUrl = url;

  const domain = extractDomain(url);
  if (!domain) return;

  const category = await classifySite(url);

  // Record visit
  await incrementVisit(category, domain);

  // Update tracking state
  const state = await getTrackingState();
  const now = Date.now();

  if (state.currentDomain !== domain) {
    // Site changed
    if (category === CATEGORIES.UNPRODUCTIVE) {
      await saveTrackingState({
        currentDomain: domain,
        category,
        startTime: now,
        unproductiveMinutes: 0
      });
    } else {
      // Reset tracking when visiting productive/neutral site
      await saveTrackingState({
        currentDomain: domain,
        category,
        startTime: now,
        unproductiveMinutes: 0
      });
    }
  }
}

// Periodic alarm check for unproductive time
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;

  const state = await getTrackingState();
  if (!state.currentDomain || state.category !== CATEGORIES.UNPRODUCTIVE || !state.startTime) {
    return;
  }

  const settings = await getNotificationSettings();
  if (!settings.enabled) return;

  const now = Date.now();
  const elapsedMinutes = Math.floor((now - state.startTime) / 60000);

  if (elapsedMinutes >= settings.thresholdMinutes) {
    const lastNotified = state.unproductiveMinutes || 0;

    if (lastNotified === 0) {
      // First notification
      await sendNotification(elapsedMinutes, state.currentDomain);
      state.unproductiveMinutes = elapsedMinutes;
      await saveTrackingState(state);
    } else if (settings.repeat) {
      const sinceLast = elapsedMinutes - lastNotified;
      if (sinceLast >= settings.repeatIntervalMinutes) {
        await sendNotification(elapsedMinutes, state.currentDomain);
        state.unproductiveMinutes = elapsedMinutes;
        await saveTrackingState(state);
      }
    }
  }
});

async function sendNotification(minutes, domain) {
  const notificationId = `browse-insight-${Date.now()}`;

  chrome.notifications.create(notificationId, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('assets/icons/icon128.png'),
    title: '⚠️ Browse Insight 알림',
    message: `지금 딴짓 ${minutes}분째입니다! (${domain})`,
    priority: 2
  });

  // Auto-clear after 10 seconds
  setTimeout(() => {
    chrome.notifications.clear(notificationId);
  }, 10000);
}
