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
      chrome.storage.sync.set(defaults);
    }
  });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === 'broadcastConfig') {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'config', data: msg.data }).catch(() => {});
        }
      });
    });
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
