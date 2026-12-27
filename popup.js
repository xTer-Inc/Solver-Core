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
  const elSaveBtn = document.getElementById('saveBtn');
  const elTestBtn = document.getElementById('testBtn');

  function setStatus(text, color = '#94a3b8') {
    elStatus.style.color = color;
    elStatus.textContent = text;
  }

  function updateUIState() {
    elStateLabel.textContent = elEnabled.checked ? 'Trạng thái: ĐANG BẬT' : 'Trạng thái: ĐANG TẮT';
    elDelayBox.classList.toggle('disabled', elManual.checked);
  }

  function syncDelayLabels() {
    elAnswerVal.textContent = elAnswerDelay.value;
    elNextVal.textContent = elNextDelay.value;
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
    if (chrome.runtime.lastError) {
      setStatus(`Lỗi đọc cấu hình: ${chrome.runtime.lastError.message}`, '#f87171');
      return;
    }
    elEnabled.checked = cfg.extensionEnabled !== false;
    elManual.checked = !!cfg.manualMode;
    elHotkey.value = cfg.toggleHotkey || 'Ctrl+Q';
    elProvider.value = cfg.provider || 'gemini';
    elApiKey.value = cfg.apiKey || '';
    elModel.value = cfg.model || 'gemini-3.1-flash-lite';
    const ans = cfg.delays?.answer ?? 1200;
    const nxt = cfg.delays?.next ?? 1500;
    elAnswerDelay.value = String(ans);
    elNextDelay.value = String(nxt);
    syncDelayLabels();
    updateUIState();
  });

  elEnabled.addEventListener('change', updateUIState);
  elManual.addEventListener('change', updateUIState);

  // Fix thanh trượt không cập nhật số khi kéo
  ['input', 'change'].forEach(evt => {
    elAnswerDelay.addEventListener(evt, syncDelayLabels);
    elNextDelay.addEventListener(evt, syncDelayLabels);
  });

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

  function collectConfig() {
    return {
      extensionEnabled: elEnabled.checked,
      manualMode: elManual.checked,
      toggleHotkey: elHotkey.value || 'Ctrl+Q',
      provider: elProvider.value,
      apiKey: elApiKey.value.trim(),
      model: elModel.value.trim() || 'gemini-3.1-flash-lite',
      delays: {
        answer: parseInt(elAnswerDelay.value, 10) || 1200,
        next: parseInt(elNextDelay.value, 10) || 1500
      }
    };
  }

  elSaveBtn.addEventListener('click', () => {
    const data = collectConfig();
    chrome.storage.sync.set(data, () => {
      if (chrome.runtime.lastError) {
        setStatus(`Lỗi lưu cấu hình: ${chrome.runtime.lastError.message}`, '#f87171');
        return;
      }
      chrome.runtime.sendMessage({ type: 'broadcastConfig', data }, () => {});
      setStatus('Đã lưu & đồng bộ cho tất cả các tab!', '#4ade80');
      setTimeout(() => {
        if (elStatus.textContent === 'Đã lưu & đồng bộ cho tất cả các tab!') {
          setStatus('');
        }
      }, 2500);
    });
  });

  elTestBtn.addEventListener('click', async () => {
    const cfg = collectConfig();
    if (!cfg.apiKey) {
      setStatus('Vui lòng nhập API Key trước khi test!', '#f87171');
      return;
    }
    setStatus('Đang kiểm tra kết nối API...', '#38bdf8');
    elTestBtn.disabled = true;
    try {
      const result = await window.AIProviders.testConnection(cfg);
      if (result.ok) {
        setStatus(result.message, '#4ade80');
      } else {
        setStatus(result.message, '#facc15');
      }
    } catch (err) {
      setStatus(`Lỗi: ${err.message}`, '#f87171');
    } finally {
      elTestBtn.disabled = false;
    }
  });
});
