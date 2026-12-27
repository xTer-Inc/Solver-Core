document.addEventListener('DOMContentLoaded', () => {
  const elEnabled = document.getElementById('extensionEnabled');
  const elStateLabel = document.getElementById('stateLabel');
  const elManual = document.getElementById('manualMode');
  const elHotkey = document.getElementById('toggleHotkey');
  const elProvider = document.getElementById('provider');
  const elApiKey = document.getElementById('apiKey');
  const elModel = document.getElementById('model');
  const elAnswerDelay = document.getElementById('answerDelay');
  const elNextDelay = document.getElementById('nextDelay');
  const elAnswerVal = document.getElementById('answerDelayVal');
  const elNextVal = document.getElementById('nextDelayVal');
  const elDelayBox = document.getElementById('delayBox');
  const elStatus = document.getElementById('statusMsg');

  function updateUIState() {
    elStateLabel.textContent = elEnabled.checked ? 'Trạng thái: ĐANG BẬT' : 'Trạng thái: ĐANG TẮT';
    elDelayBox.classList.toggle('disabled', elManual.checked);
  }

  chrome.storage.sync.get([
    'extensionEnabled',
    'manualMode',
    'toggleHotkey',
    'provider',
    'apiKey',
    'model',
    'delays'
  ], (cfg) => {
    elEnabled.checked = cfg.extensionEnabled !== false;
    elManual.checked = !!cfg.manualMode;
    elHotkey.value = cfg.toggleHotkey || 'Ctrl+Q';
    elProvider.value = cfg.provider || 'gemini';
    elApiKey.value = cfg.apiKey || '';
    elModel.value = cfg.model || 'gemini-3.1-flash-lite';
    const ans = cfg.delays?.answer ?? 1200;
    const nxt = cfg.delays?.next ?? 1500;
    elAnswerDelay.value = ans;
    elNextDelay.value = nxt;
    elAnswerVal.textContent = ans;
    elNextVal.textContent = nxt;
    updateUIState();
  });

  elEnabled.addEventListener('change', updateUIState);
  elManual.addEventListener('change', updateUIState);
  elAnswerDelay.addEventListener('input', () => { elAnswerVal.textContent = elAnswerDelay.value; });
  elNextDelay.addEventListener('input', () => { elNextVal.textContent = elNextDelay.value; });

  elHotkey.addEventListener('keydown', (e) => {
    e.preventDefault();
    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (e.metaKey) parts.push('Meta');
    const key = e.key;
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return;
    parts.push(key.length === 1 ? key.toUpperCase() : key);
    elHotkey.value = parts.join('+');
  });

  document.getElementById('saveBtn').addEventListener('click', () => {
    const data = {
      extensionEnabled: elEnabled.checked,
      manualMode: elManual.checked,
      toggleHotkey: elHotkey.value || 'Ctrl+Q',
      provider: elProvider.value,
      apiKey: elApiKey.value.trim(),
      model: elModel.value.trim() || 'gemini-3.1-flash-lite',
      delays: {
        answer: parseInt(elAnswerDelay.value, 10),
        next: parseInt(elNextDelay.value, 10)
      }
    };
    chrome.storage.sync.set(data, () => {
      chrome.runtime.sendMessage({ type: 'broadcastConfig', data });
      elStatus.style.color = '#4ade80';
      elStatus.textContent = 'Đã lưu & đồng bộ cho tất cả các tab!';
      setTimeout(() => { elStatus.textContent = ''; }, 2500);
    });
  });

  document.getElementById('testBtn').addEventListener('click', async () => {
    elStatus.style.color = '#38bdf8';
    elStatus.textContent = 'Đang kiểm tra kết nối API...';
    chrome.storage.sync.set({
      provider: elProvider.value,
      apiKey: elApiKey.value.trim(),
      model: elModel.value.trim() || 'gemini-3.1-flash-lite'
    }, async () => {
      try {
        const ok = await window.AIProviders.testConnection();
        elStatus.style.color = ok ? '#4ade80' : '#facc15';
        elStatus.textContent = ok ? 'Kết nối thành công!' : 'Phản hồi chưa đúng định dạng.';
      } catch (err) {
        elStatus.style.color = '#f87171';
        elStatus.textContent = `Lỗi: ${err.message}`;
      }
    });
  });
});
