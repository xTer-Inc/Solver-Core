const DEFAULT_HOTKEY = 'Ctrl+Q';

function applyManualModeUI(isManual) {
  const answerDelay = document.getElementById('answerDelay');
  const nextDelay = document.getElementById('nextDelay');
  const answerLabel = document.getElementById('answerLabel');
  const nextLabel = document.getElementById('nextLabel');
  const answerVal = document.getElementById('answerVal');
  const nextVal = document.getElementById('nextVal');

  answerDelay.disabled = isManual;
  nextDelay.disabled = isManual;
  answerLabel.classList.toggle('disabled-label', isManual);
  nextLabel.classList.toggle('disabled-label', isManual);
  answerVal.classList.toggle('disabled-label', isManual);
  nextVal.classList.toggle('disabled-label', isManual);
}

function applyExtStateUI(enabled) {
  const lbl = document.getElementById('extStateLabel');
  lbl.textContent = enabled ? 'Trạng thái: ĐANG BẬT' : 'Trạng thái: ĐANG TẮT';
  lbl.classList.toggle('state-on', enabled);
  lbl.classList.toggle('state-off', !enabled);
}

function formatHotkey(e) {
  const parts = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (e.metaKey) parts.push('Meta');

  const key = e.key;
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return null;

  const normalizedKey = key.length === 1 ? key.toUpperCase() : key;
  parts.push(normalizedKey);
  return parts.join('+');
}

document.addEventListener('DOMContentLoaded', async function () {
  const cfg = await chrome.storage.sync.get([
    'provider',
    'apiKey',
    'model',
    'delays',
    'manualMode',
    'extensionEnabled',
    'toggleHotkey'
  ]);

  document.getElementById('provider').value = cfg.provider || 'gemini';
  document.getElementById('apiKey').value = cfg.apiKey || '';
  document.getElementById('model').value = cfg.model || 'gemini-3.1-flash-lite';

  const isEnabled = cfg.extensionEnabled !== false;
  document.getElementById('extensionEnabled').checked = isEnabled;
  applyExtStateUI(isEnabled);

  document.getElementById('toggleHotkey').value = cfg.toggleHotkey || DEFAULT_HOTKEY;

  const isManual = !!cfg.manualMode;
  document.getElementById('manualMode').checked = isManual;
  applyManualModeUI(isManual);

  if (cfg.delays) {
    document.getElementById('answerDelay').value = cfg.delays.answer / 1000;
    document.getElementById('answerVal').textContent = (cfg.delays.answer / 1000) + 's';
    document.getElementById('nextDelay').value = cfg.delays.next / 1000;
    document.getElementById('nextVal').textContent = (cfg.delays.next / 1000) + 's';
  }
});

// Tự nhận diện tổ hợp phím khi người dùng bấm vào ô phím tắt
const hotkeyInput = document.getElementById('toggleHotkey');
hotkeyInput.addEventListener('focus', function () {
  this.classList.add('recording');
  this.value = 'Nhấn tổ hợp phím...';
});
hotkeyInput.addEventListener('blur', async function () {
  this.classList.remove('recording');
  if (this.value === 'Nhấn tổ hợp phím...') {
    const cfg = await chrome.storage.sync.get(['toggleHotkey']);
    this.value = cfg.toggleHotkey || DEFAULT_HOTKEY;
  }
});
hotkeyInput.addEventListener('keydown', function (e) {
  e.preventDefault();
  e.stopPropagation();
  const combo = formatHotkey(e);
  if (!combo) return;
  this.value = combo;
  this.classList.remove('recording');
  this.blur();
});

document.getElementById('extensionEnabled').addEventListener('change', function () {
  applyExtStateUI(this.checked);
});

document.getElementById('manualMode').addEventListener('change', function () {
  applyManualModeUI(this.checked);
});

document.getElementById('answerDelay').addEventListener('input', function () {
  document.getElementById('answerVal').textContent = this.value + 's';
});
document.getElementById('nextDelay').addEventListener('input', function () {
  document.getElementById('nextVal').textContent = this.value + 's';
});

function showStatus(text, ok) {
  const s = document.getElementById('status');
  s.style.display = 'block';
  s.className = 'status ' + (ok ? 'ok' : 'err');
  s.textContent = text;
}

document.getElementById('testBtn').addEventListener('click', async function () {
  const provider = document.getElementById('provider').value;
  const key = document.getElementById('apiKey').value.trim();
  const model = document.getElementById('model').value.trim();

  if (!key) return showStatus('Vui lòng nhập API Key', false);
  if (!model) return showStatus('Vui lòng nhập Model', false);

  showStatus('Đang test...', true);

  try {
    let url, opts, answer;
    if (provider === 'gemini') {
      url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
      opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: '2+2=?' }] }] }) };
    } else if (provider === 'openai') {
      url = 'https://api.openai.com/v1/chat/completions';
      opts = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` }, body: JSON.stringify({ model: model, messages: [{ role: 'user', content: '2+2=?' }] }) };
    } else {
      url = 'https://api.anthropic.com/v1/messages';
      opts = { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: model, max_tokens: 50, messages: [{ role: 'user', content: '2+2=?' }] }) };
    }

    const r = await fetch(url, opts);
    const j = await r.json();
    if (j.error) return showStatus('LỖI: ' + j.error.message, false);

    if (provider === 'gemini') answer = j.candidates[0].content.parts[0].text;
    else if (provider === 'anthropic') answer = j.content[0].text;
    else answer = j.choices[0].message.content;

    showStatus('OK: ' + answer.trim(), true);
  } catch (e) {
    showStatus('LỖI: ' + e.message, false);
  }
});

document.getElementById('save').addEventListener('click', function () {
  const provider = document.getElementById('provider').value;
  const apiKey = document.getElementById('apiKey').value.trim();
  const model = document.getElementById('model').value.trim();
  const answerDelay = parseInt(document.getElementById('answerDelay').value) * 1000;
  const nextDelay = parseInt(document.getElementById('nextDelay').value) * 1000;
  const manualMode = document.getElementById('manualMode').checked;
  const extensionEnabled = document.getElementById('extensionEnabled').checked;
  const rawHotkey = document.getElementById('toggleHotkey').value.trim();
  const toggleHotkey = (rawHotkey && rawHotkey !== 'Nhấn tổ hợp phím...') ? rawHotkey : DEFAULT_HOTKEY;

  if (!apiKey) return showStatus('API Key bắt buộc', false);
  if (!model) return showStatus('Model bắt buộc', false);

  const data = {
    provider: provider,
    apiKey: apiKey,
    model: model,
    manualMode: manualMode,
    extensionEnabled: extensionEnabled,
    toggleHotkey: toggleHotkey,
    delays: {
      answer: answerDelay,
      next: nextDelay
    }
  };

  chrome.storage.sync.set(data, function () {
    chrome.tabs.query({}, function (tabs) {
      tabs.forEach(t => chrome.tabs.sendMessage(t.id, { type: 'config', data: data }).catch(() => {}));
    });
    showStatus('Đã lưu cấu hình (' + toggleHotkey + ')', true);
  });
});
