// background.js - tracks active tab time per-origin and periodically sends to backend

const STORAGE_KEY = 'time_accumulator';
let current = {
  tabId: null,
  origin: null,
  start: null
};

async function loadAccumulator() {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  return res[STORAGE_KEY] || {};
}

async function saveAccumulator(acc) {
  await chrome.storage.local.set({ [STORAGE_KEY]: acc });
}

function getOriginFromUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname;
  } catch (e) {
    return null;
  }
}

async function startTracking(tabId, url) {
  const origin = getOriginFromUrl(url);
  if (!origin) return;
  stopTracking();
  current = { tabId, origin, start: Date.now() };
}

async function stopTracking() {
  if (!current.start || !current.origin) return;
  const elapsed = Math.floor((Date.now() - current.start) / 1000); // seconds
  const acc = await loadAccumulator();
  acc[current.origin] = (acc[current.origin] || 0) + elapsed;
  await saveAccumulator(acc);
  current = { tabId: null, origin: null, start: null };
}

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url && tab.active) {
      startTracking(tab.id, tab.url);
    } else {
      stopTracking();
    }
  } catch (e) { /* ignore */ }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active && tab.url) {
    startTracking(tabId, tab.url);
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    await stopTracking();
    return;
  }
  const tabs = await chrome.tabs.query({ active: true, windowId });
  if (tabs && tabs[0]) {
    startTracking(tabs[0].id, tabs[0].url);
  }
});

chrome.alarms.create('flushToBackend', { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'flushToBackend') {
    await stopTracking();
    const acc = await loadAccumulator();
    const entries = Object.entries(acc);
    if (entries.length === 0) return;

    const now = new Date().toISOString();
    const payload = entries.map(([origin, seconds]) => ({ origin, seconds, timestamp: now }));

    try {
      const BACKEND = await chrome.storage.local.get('backendUrl');
      const url = (BACKEND && BACKEND.backendUrl) ? BACKEND.backendUrl : 'http://localhost:4000/api/sessions/bulk';

      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessions: payload })
      });

      await saveAccumulator({});
    } catch (e) {
      console.error('Failed to flush time to backend', e);
    }
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'GET_ACC') {
    loadAccumulator().then(acc => sendResponse({ acc }));
    return true;
  }
  if (msg && msg.type === 'FLUSH_NOW') {
    stopTracking().then(() => sendResponse({ ok: true }));
    return true;
  }
});
