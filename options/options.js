// Browse Insight - Options Page Logic

import {
  getCustomRules,
  saveCustomRules,
  getNotificationSettings,
  saveNotificationSettings
} from '../utils/storage.js';
import { STORAGE_KEYS } from '../utils/constants.js';

let customRules = { productive: [], unproductive: [] };

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  setupEventListeners();
});

async function loadSettings() {
  // Load notification settings
  const notifSettings = await getNotificationSettings();
  document.getElementById('notifEnabled').checked = notifSettings.enabled;
  document.getElementById('thresholdMinutes').value = notifSettings.thresholdMinutes;
  document.getElementById('notifRepeat').checked = notifSettings.repeat;
  document.getElementById('repeatInterval').value = notifSettings.repeatIntervalMinutes;

  // Load custom rules
  customRules = await getCustomRules();
  renderTags();
}

function renderTags() {
  renderTagList('productiveTags', customRules.productive || [], 'productive');
  renderTagList('unproductiveTags', customRules.unproductive || [], 'unproductive');
}

function renderTagList(containerId, domains, category) {
  const container = document.getElementById(containerId);

  if (domains.length === 0) {
    container.innerHTML = '<span style="color: #64748b; font-size: 12px;">커스텀 규칙이 없습니다</span>';
    return;
  }

  container.innerHTML = domains.map(domain => `
    <span class="tag ${category}">
      ${domain}
      <button class="tag-remove" data-domain="${domain}" data-category="${category}">&times;</button>
    </span>
  `).join('');

  container.querySelectorAll('.tag-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      removeDomain(btn.dataset.category, btn.dataset.domain);
    });
  });
}

function removeDomain(category, domain) {
  customRules[category] = customRules[category].filter(d => d !== domain);
  renderTags();
}

function addDomain(category, inputId) {
  const input = document.getElementById(inputId);
  const domain = input.value.trim().toLowerCase();

  if (!domain) return;

  // Basic domain validation
  if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}$/.test(domain)) {
    showStatus('올바른 도메인을 입력하세요', true);
    return;
  }

  if (!customRules[category]) customRules[category] = [];

  // Check for duplicates
  if (customRules[category].includes(domain)) {
    showStatus('이미 추가된 도메인입니다', true);
    return;
  }

  // Remove from opposite category if exists
  const opposite = category === 'productive' ? 'unproductive' : 'productive';
  customRules[opposite] = (customRules[opposite] || []).filter(d => d !== domain);

  customRules[category].push(domain);
  input.value = '';
  renderTags();
}

function setupEventListeners() {
  // Add domain buttons
  document.getElementById('addProductiveBtn').addEventListener('click', () => {
    addDomain('productive', 'addProductiveInput');
  });

  document.getElementById('addUnproductiveBtn').addEventListener('click', () => {
    addDomain('unproductive', 'addUnproductiveInput');
  });

  // Enter key for inputs
  document.getElementById('addProductiveInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addDomain('productive', 'addProductiveInput');
  });

  document.getElementById('addUnproductiveInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addDomain('unproductive', 'addUnproductiveInput');
  });

  // Save button
  document.getElementById('saveBtn').addEventListener('click', saveAllSettings);

  // Clear data button
  document.getElementById('clearDataBtn').addEventListener('click', clearData);
}

async function saveAllSettings() {
  // Save notification settings
  const notifSettings = {
    enabled: document.getElementById('notifEnabled').checked,
    thresholdMinutes: parseInt(document.getElementById('thresholdMinutes').value) || 30,
    repeat: document.getElementById('notifRepeat').checked,
    repeatIntervalMinutes: parseInt(document.getElementById('repeatInterval').value) || 10
  };
  await saveNotificationSettings(notifSettings);

  // Save custom rules
  await saveCustomRules(customRules);

  showStatus('설정이 저장되었습니다!');
}

async function clearData() {
  if (!confirm('정말로 모든 통계 데이터를 삭제하시겠습니까?\n설정은 유지됩니다.')) {
    return;
  }

  const allData = await chrome.storage.local.get(null);
  const statsKeys = Object.keys(allData).filter(key =>
    key.startsWith(STORAGE_KEYS.DAILY_STATS_PREFIX) || key === STORAGE_KEYS.TRACKING_STATE
  );

  if (statsKeys.length > 0) {
    await chrome.storage.local.remove(statsKeys);
  }

  showStatus('데이터가 삭제되었습니다');
}

function showStatus(message, isError = false) {
  const status = document.getElementById('saveStatus');
  status.textContent = message;
  status.style.color = isError ? '#ef4444' : '#22c55e';
  setTimeout(() => {
    status.textContent = '';
  }, 3000);
}
