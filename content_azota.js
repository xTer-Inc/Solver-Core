(function () {
  let isManualMode = false;
  let isCorrecting = false;
  let isEnabled = true;
  let toggleHotkey = 'Ctrl+Q';

  function formatHotkeyEvent(e) {
    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (e.metaKey) parts.push('Meta');
    const key = e.key;
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(key)) return '';
    parts.push(key.length === 1 ? key.toUpperCase() : key);
    return parts.join('+');
  }

  chrome.storage.sync.get(['manualMode', 'extensionEnabled', 'toggleHotkey']).then(cfg => {
    isManualMode = !!cfg.manualMode;
    isEnabled = cfg.extensionEnabled !== false;
    toggleHotkey = cfg.toggleHotkey || 'Ctrl+Q';
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'config' && msg.data) {
      isManualMode = !!msg.data.manualMode;
      isEnabled = msg.data.extensionEnabled !== false;
      if (msg.data.toggleHotkey) toggleHotkey = msg.data.toggleHotkey;
    }
  });

  document.addEventListener('keydown', (e) => {
    const combo = formatHotkeyEvent(e);
    if (!combo || combo.toLowerCase() !== toggleHotkey.toLowerCase()) return;
    e.preventDefault();
    e.stopPropagation();
    isEnabled = !isEnabled;
    chrome.storage.sync.set({ extensionEnabled: isEnabled });
  }, true);

  const getQuestion = () => {
    var qText = document.querySelector('.question-content, .question-title, [class*="question"]')?.innerText || '';
    if (!qText) return null;
    var options = [];
    document.querySelectorAll('.answer-item, .answer-content, [class*="answer"] label').forEach(el => {
      var t = el.innerText?.trim();
      if (t && t.length < 500 && options.indexOf(t) === -1) options.push(t);
    });
    return { question: qText, choices: options };
  };

  document.addEventListener('click', async (e) => {
    if (!isEnabled || !isManualMode || isCorrecting) return;

    const labels = Array.from(document.querySelectorAll('.answer-item, .answer-content label, [class*="answer"] label'));
    const userPickedIdx = labels.findIndex(el => el === e.target || el.contains(e.target));
    if (userPickedIdx === -1) return;

    const q = getQuestion();
    if (!q || q.choices.length < 2) return;

    isCorrecting = true;
    try {
      const indices = await AIProviders.ask(q.question, q.choices, false);
      if (!isEnabled || !indices || indices.length === 0) return;
      const correctIdx = indices[0];
      if (userPickedIdx !== correctIdx && labels[correctIdx]) {
        labels[correctIdx].click();
        const input = labels[correctIdx].querySelector('input');
        if (input) {
          input.click();
          input.checked = true;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    } catch (_) {
    } finally {
      setTimeout(() => { isCorrecting = false; }, 300);
    }
  }, true);

  const solveAzota = async () => {
    if (!isEnabled || isManualMode) return;
    var q = getQuestion();
    if (!q || q.choices.length < 2) return;

    const cfg = await chrome.storage.sync.get(['delays']);
    const ANSWER_WAIT = cfg.delays ? cfg.delays.answer : 15000;
    const NEXT_WAIT = cfg.delays ? cfg.delays.next : 60000;

    try {
      var indices = await AIProviders.ask(q.question, q.choices, false);
      if (!indices || indices.length === 0 || !isEnabled || isManualMode) return;

      var idx = indices[0];
      var labels = document.querySelectorAll('.answer-item, .answer-content label, [class*="answer"] label');
      if (labels[idx]) {
        labels[idx].click();
        var input = labels[idx].querySelector('input');
        if (input) {
          input.click();
          input.checked = true;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      } else {
        return;
      }

      await new Promise(r => setTimeout(r, ANSWER_WAIT));
      await new Promise(r => setTimeout(r, NEXT_WAIT));
      if (!isEnabled || isManualMode) return;

      var btns = document.querySelectorAll('button, a');
      for (var i = 0; i < btns.length; i++) {
        var t = (btns[i].innerText || '').toLowerCase();
        if ((t.includes('cau tiep') || t.includes('tiếp theo') || t.includes('next')) && !btns[i].disabled) {
          btns[i].click();
          break;
        }
      }
    } catch (_) {}
  };

  var lastQ = '';
  setInterval(() => {
    if (!isEnabled || isManualMode) return;
    var q = getQuestion();
    if (q && q.question !== lastQ) {
      lastQ = q.question;
      solveAzota();
    }
  }, 2000);
})();
