function broadcastToAllTabs(message) {
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach((tab) => {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, message).catch(() => {});
      }
    });
  });
}

function updateBadge(isEnabled) {
  chrome.action.setBadgeText({ text: isEnabled ? 'ON' : 'OFF' });
  chrome.action.setBadgeBackgroundColor({ color: isEnabled ? '#16a34a' : '#dc2626' });
}

function setExtensionEnabled(newState, callback) {
  const enabled = !!newState;
  chrome.storage.sync.set({ extensionEnabled: enabled }, () => {
    updateBadge(enabled);
    broadcastToAllTabs({ type: 'setEnabled', enabled });
    if (typeof callback === 'function') callback(enabled);
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get([
    'extensionEnabled',
    'manualMode',
    'toggleHotkey',
    'provider',
    'apiKey',
    'model',
    'delays'
  ], (cfg) => {
    const defaults = {};
    if (typeof cfg.extensionEnabled !== 'boolean') defaults.extensionEnabled = true;
    if (typeof cfg.manualMode !== 'boolean') defaults.manualMode = false;
    if (!cfg.toggleHotkey) defaults.toggleHotkey = 'Ctrl+Q';
    if (!cfg.provider) defaults.provider = 'gemini';
    if (!cfg.model) defaults.model = 'gemini-3.1-flash-lite';
    if (!cfg.delays) defaults.delays = { answer: 1200, next: 1500 };

    if (Object.keys(defaults).length > 0) {
      chrome.storage.sync.set(defaults, () => {
        updateBadge(cfg.extensionEnabled !== false);
      });
    } else {
      updateBadge(cfg.extensionEnabled !== false);
    }
  });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.sync.get(['extensionEnabled'], (cfg) => {
    updateBadge(cfg.extensionEnabled !== false);
  });
});

// Phím tắt cấp trình duyệt (hoạt động 100% kể cả trong quiz-secure-window)
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-extension') {
    chrome.storage.sync.get(['extensionEnabled'], (cfg) => {
      const next = !(cfg.extensionEnabled !== false);
      setExtensionEnabled(next);
    });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === 'togglePower') {
    chrome.storage.sync.get(['extensionEnabled'], (cfg) => {
      const next = typeof msg.enabled === 'boolean'
        ? msg.enabled
        : !(cfg.extensionEnabled !== false);
      setExtensionEnabled(next, (state) => {
        sendResponse({ ok: true, enabled: state });
      });
    });
    return true;
  }

  if (msg.type === 'broadcastConfig') {
    broadcastToAllTabs({ type: 'config', data: msg.data });
    sendResponse({ ok: true });
    return true;
  }

  if (msg.type === 'fetchAI') {
    fetch(msg.url, msg.options)
      .then(async (res) => {
        const text = await res.text();
        sendResponse({ ok: res.ok, status: res.status, text });
      })
      .catch((err) => {
        sendResponse({ ok: false, error: err.message || 'Network error' });
      });
    return true;
  }
});
