(function () {
  let isEnabled = true;
  let isManualMode = false;
  let toggleHotkey = 'Ctrl+Q';
  let isWorking = false;
  let scanTimer = null;
  const completedIds = new Set();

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

  function applyEnabledState(enabled) {
    isEnabled = !!enabled;
    if (!isEnabled) {
      if (scanTimer) {
        clearInterval(scanTimer);
        scanTimer = null;
      }
    } else {
      if (!scanTimer) {
        scanTimer = setInterval(scanMoodle, 2000);
        scanMoodle();
      }
    }
  }

  chrome.storage.sync.get(['manualMode', 'extensionEnabled', 'toggleHotkey']).then(cfg => {
    isManualMode = !!cfg.manualMode;
    toggleHotkey = cfg.toggleHotkey || 'Ctrl+Q';
    applyEnabledState(cfg.extensionEnabled !== false);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes.extensionEnabled) {
      applyEnabledState(changes.extensionEnabled.newValue !== false);
    }
    if (changes.manualMode) {
      isManualMode = !!changes.manualMode.newValue;
    }
    if (changes.toggleHotkey && changes.toggleHotkey.newValue) {
      toggleHotkey = changes.toggleHotkey.newValue;
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg) return;
    if (msg.type === 'setEnabled') {
      applyEnabledState(msg.enabled);
    } else if (msg.type === 'config' && msg.data) {
      isManualMode = !!msg.data.manualMode;
      if (msg.data.toggleHotkey) toggleHotkey = msg.data.toggleHotkey;
    }
  });

  // Phím tắt dự phòng (song song với chrome.commands)
  document.addEventListener('keydown', (e) => {
    const combo = formatHotkeyEvent(e);
    if (!combo || combo.toLowerCase() !== toggleHotkey.toLowerCase()) return;
    e.preventDefault();
    e.stopPropagation();
    chrome.runtime.sendMessage({ type: 'togglePower' }, () => {});
  }, true);

  function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  function extractMoodleQuestion(qEl) {
    const qTextEl = qEl.querySelector('.qtext');
    const qText = qTextEl ? qTextEl.innerText.trim() : '';
    const inputs = Array.from(qEl.querySelectorAll('.answer input[type="radio"], .answer input[type="checkbox"]'));
    const choices = inputs.map(input => {
      const container = input.closest('.r0, .r1, div');
      const label = container ? (container.querySelector('[data-region="answer-label"], label') || container) : input;
      const text = (label.innerText || '').trim();
      return { input, text };
    });
    const isMulti = inputs.some(i => i.type === 'checkbox');
    return { qText, choices, isMulti };
  }

  document.addEventListener('change', async (e) => {
    if (!isEnabled || !isManualMode) return;
    const target = e.target;
    if (!target || !target.matches || !target.matches('.que .answer input[type="radio"]')) return;

    const qEl = target.closest('.que');
    if (!qEl) return;
    const { qText, choices } = extractMoodleQuestion(qEl);
    if (!qText || choices.length < 2) return;

    try {
      const indices = await AIProviders.ask(qText, choices.map(c => c.text), false);
      if (!isEnabled || !indices || indices.length === 0) return;
      const correctIdx = indices[0];
      if (choices[correctIdx] && choices[correctIdx].input !== target) {
        choices[correctIdx].input.checked = true;
        choices[correctIdx].input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } catch (_) {}
  }, true);

  function findNextButton() {
    const nextBtn = document.querySelector('input.mod_quiz-next-nav, button.mod_quiz-next-nav');
    if (!nextBtn || nextBtn.disabled) return null;
    const val = (nextBtn.value || nextBtn.innerText || '').toLowerCase();
    if (val.includes('finish') || val.includes('nộp') || val.includes('kết thúc') || val.includes('hoàn thành')) {
      return null;
    }
    return nextBtn;
  }

  async function scanMoodle() {
    if (!isEnabled || isManualMode || isWorking) return;
    const questions = Array.from(document.querySelectorAll('.que.multichoice, .que.truefalse'));
    if (questions.length === 0) return;

    const cfg = await chrome.storage.sync.get(['delays']);
    const answerDelay = cfg.delays?.answer ?? 1200;
    const nextDelay = cfg.delays?.next ?? 1500;

    isWorking = true;
    try {
      for (const qEl of questions) {
        if (!isEnabled || isManualMode) break;
        const qid = qEl.id || qEl.querySelector('.qno')?.innerText || '';
        if (!qid || completedIds.has(qid)) continue;

        const { qText, choices, isMulti } = extractMoodleQuestion(qEl);
        if (!qText || choices.length < 2) continue;

        const alreadyChecked = choices.some(c => c.input.checked && c.input.value !== '-1');
        if (alreadyChecked) {
          completedIds.add(qid);
          continue;
        }

        try {
          const indices = await AIProviders.ask(qText, choices.map(c => c.text), isMulti);
          if (!isEnabled || !indices || indices.length === 0) continue;

          indices.forEach(idx => {
            if (choices[idx]) {
              choices[idx].input.click();
              choices[idx].input.checked = true;
              choices[idx].input.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
          completedIds.add(qid);
          await sleep(answerDelay);
        } catch (_) {}
      }

      if (!isEnabled || isManualMode) return;

      const nextBtn = findNextButton();
      if (nextBtn) {
        await sleep(nextDelay);
        if (isEnabled && !isManualMode) nextBtn.click();
      }
    } finally {
      isWorking = false;
    }
  }
})();
