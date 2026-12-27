document.addEventListener('DOMContentLoaded', () => {
  const elPowerBtn = document.getElementById('powerBtn');
  const elPowerBar = document.getElementById('powerBar');
  const elStateLabel = document.getElementById('stateLabel');
  const elShortcutHint = document.getElementById('shortcutHint');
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

  let currentEnabled = true;

  function setStatus(text, color = '#94a3b8') {
    elStatus.style.color = color;
    elStatus.textContent = text;
  }

  function renderPowerUI(enabled) {
    currentEnabled = !!enabled;
    elPowerBtn.classList.toggle('on', currentEnabled);
    elPowerBtn.classList.toggle('off', !currentEnabled);
    elPowerBar.classList.toggle('on', currentEnabled);
    elPowerBar.classList.toggle('off', !currentEnabled);
    elStateLabel.textContent = currentEnabled ? 'Trạng thái: ĐANG MỞ' : 'Trạng thái: ĐÃ TẮT';
  }

  function updateDelayBoxState() {
    elDelayBox.classList.toggle('disabled', elManual.checked);
  }

  function syncDelayLabels() {
    elAnswerVal.textContent = elAnswerDelay.value;
    elNextVal.textContent = elNextDelay.value;
  }

  // Nạp cấu hình ban đầu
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
    renderPowerUI(cfg.extensionEnabled !== false);
    elManual.checked = !!cfg.manualMode;
    elHotkey.value = cfg.toggleHotkey || 'Ctrl+Q';
    elShortcutHint.textContent = elHotkey.value;
    elProvider.value = cfg.provider || 'gemini';
    elApiKey.value = cfg.apiKey || '';
    elModel.value = cfg.model || 'gemini-3.1-flash-lite';
    const ans = cfg.delays?.answer ?? 1200;
    const nxt = cfg.delays?.next ?? 1500;
    elAnswerDelay.value = String(ans);
    elNextDelay.value = String(nxt);
    syncDelayLabels();
    updateDelayBoxState();
  });

  // Đồng bộ tức thì nếu bấm phím tắt Ctrl+Q khi popup đang mở
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.extensionEnabled) {
      renderPowerUI(changes.extensionEnabled.newValue !== false);
    }
  });

  // Nút nguồn bật/tắt tức thì (KHÔNG liên quan nút Lưu cấu hình)
  elPowerBtn.addEventListener('click', () => {
    const nextState = !currentEnabled;
    chrome.runtime.sendMessage({ type: 'togglePower', enabled: nextState }, (resp) => {
      if (resp && typeof resp.enabled === 'boolean') {
        renderPowerUI(resp.enabled);
        setStatus(resp.enabled ? 'Đã MỞ extension!' : 'Đã TẮT extension hoàn toàn!', resp.enabled ? '#4ade80' : '#f87171');
      } else {
        chrome.storage.sync.set({ extensionEnabled: nextState }, () => {
          renderPowerUI(nextState);
        });
      }
    });
  });

  elManual.addEventListener('change', updateDelayBoxState);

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
    elShortcutHint.textContent = elHotkey.value;
  });

  // CHỈ lưu các cấu hình còn lại — TUYỆT ĐỐI KHÔNG ghi đè extensionEnabled
  function collectOtherConfig() {
    return {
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
    const data = collectOtherConfig();
    chrome.storage.sync.set(data, () => {
      if (chrome.runtime.lastError) {
        setStatus(`Lỗi lưu cấu hình: ${chrome.runtime.lastError.message}`, '#f87171');
        return;
      }
      chrome.runtime.sendMessage({ type: 'broadcastConfig', data }, () => {});
      setStatus('Đã lưu cấu hình (giữ nguyên trạng thái nguồn)!', '#4ade80');
      setTimeout(() => {
        if (elStatus.textContent === 'Đã lưu cấu hình (giữ nguyên trạng thái nguồn)!') {
          setStatus('');
        }
      }, 2500);
    });
  });

  elTestBtn.addEventListener('click', async () => {
    const cfg = collectOtherConfig();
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
