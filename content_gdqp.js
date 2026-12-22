(function () {
  let isRunning = false;
  let lastSolvedSignature = '';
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

  function extractQuestions() {
    const containers = document.querySelectorAll(
      '.question-card, .question-box, .quiz-question, .question-item, .card.mb-3, .card.mb-4, [class*="question-container"], [id*="question-"]'
    );
    const extracted = [];

    if (containers.length > 0) {
      containers.forEach((box) => {
        const qEl = box.querySelector('.question-text, .question-title, .q-text, h3, h4, h5, p, .card-title, [class*="title"], [class*="stem"]');
        const qText = qEl ? qEl.innerText.trim() : '';
        if (!qText || qText.length < 5) return;

        const choiceElements = box.querySelectorAll(
          'label, .option-item, .answer-option, .choice-item, .form-check, li[data-index], button.option-btn, [class*="option"], [class*="answer"]'
        );
        const choices = [];
        const seenTexts = new Set();

        choiceElements.forEach((el) => {
          if (el.querySelectorAll('input[type="radio"], input[type="checkbox"]').length > 1) return;
          const text = el.innerText.trim();
          if (!text || text === qText || seenTexts.has(text)) return;
          seenTexts.add(text);

          const input = el.querySelector('input[type="radio"], input[type="checkbox"]') ||
                        (el.htmlFor ? document.getElementById(el.htmlFor) : null);
          choices.push({ text, element: el, input });
        });

        if (choices.length >= 2) {
          const isMulti = box.querySelectorAll('input[type="checkbox"]').length >= 2;
          extracted.push({ root: box, qText, choices, isMulti });
        }
      });
    }

    if (extracted.length === 0) {
      const qEl = document.querySelector('#question-text, .question-text, #question, .question, .quiz-question, h2, h3, .card-header');
      const qText = qEl ? qEl.innerText.trim() : '';
      if (qText && qText.length >= 5) {
        const rawChoices = document.querySelectorAll(
          '#options label, .options label, #answers label, .options button, #options button, .option, .answer-item, .form-check, [name="answer"]'
        );
        const choices = [];
        const seenTexts = new Set();

        rawChoices.forEach((el) => {
          const container = el.closest('.form-check, label, li, button') || el;
          if (container.querySelectorAll('input[type="radio"], input[type="checkbox"]').length > 1) return;
          const text = container.innerText.trim();
          if (!text || text === qText || seenTexts.has(text)) return;
          seenTexts.add(text);

          const input = container.tagName === 'INPUT'
            ? container
            : (container.querySelector('input[type="radio"], input[type="checkbox"]') ||
              (container.htmlFor ? document.getElementById(container.htmlFor) : null));
          choices.push({ text, element: container, input });
        });

        if (choices.length >= 2) {
          const isMulti = document.querySelectorAll('input[type="checkbox"]').length >= 2;
          extracted.push({ root: document.body, qText, choices, isMulti });
        }
      }
    }
    return extracted;
  }

  function pickChoice(choice) {
    if (!choice) return false;
    try {
      if (choice.input) {
        choice.input.click();
        choice.input.checked = true;
        choice.input.dispatchEvent(new Event('input', { bubbles: true }));
        choice.input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (choice.element && choice.element !== choice.input) {
        choice.element.click();
        choice.element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  document.addEventListener('click', async (e) => {
    if (!isEnabled || !isManualMode || isCorrecting) return;

    const questions = extractQuestions();
    if (questions.length === 0) return;

    let matchedQ = null;
    let userPickedIdx = -1;

    for (const q of questions) {
      const idx = q.choices.findIndex(c => c.element === e.target || c.element.contains(e.target) || c.input === e.target);
      if (idx !== -1) {
        matchedQ = q;
        userPickedIdx = idx;
        break;
      }
    }

    if (!matchedQ || userPickedIdx === -1) return;

    isCorrecting = true;
    try {
      const indices = await AIProviders.ask(matchedQ.qText, matchedQ.choices.map(c => c.text), matchedQ.isMulti);
      if (!isEnabled || !indices || indices.length === 0) return;

      if (!matchedQ.isMulti) {
        const correctIdx = indices[0];
        if (userPickedIdx !== correctIdx && matchedQ.choices[correctIdx]) {
          pickChoice(matchedQ.choices[correctIdx]);
        }
      } else {
        matchedQ.choices.forEach((c, idx) => {
          const shouldCheck = indices.includes(idx);
          if (c.input && c.input.checked !== shouldCheck) pickChoice(c);
        });
      }
    } catch (_) {
    } finally {
      setTimeout(() => { isCorrecting = false; }, 300);
    }
  }, true);

  function clickNextButton() {
    const candidates = document.querySelectorAll('#next-btn, #btn-next, .next-btn, .btn-next, button, a.btn');
    for (let btn of candidates) {
      if (btn.disabled || btn.offsetParent === null) continue;
      const txt = (btn.innerText || btn.value || '').toLowerCase().trim();
      if (txt === 'tiếp theo' || txt === 'câu tiếp' || txt === 'câu tiếp theo' || txt === 'next' || txt.includes('câu tiếp') || txt.includes('tiếp theo') || txt.includes('next')) {
        btn.click();
        btn.dispatchEvent(new Event('click', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  async function solveGDQP() {
    if (!isEnabled || isManualMode || isRunning) return;
    const qDataList = extractQuestions();
    if (qDataList.length === 0) return;

    const signature = qDataList.map(q => q.qText).join('||');
    if (signature === lastSolvedSignature) return;

    isRunning = true;
    lastSolvedSignature = signature;

    const cfg = await chrome.storage.sync.get(['delays']);
    const ANSWER_WAIT = cfg.delays ? cfg.delays.answer : 15000;
    const NEXT_WAIT = cfg.delays ? cfg.delays.next : 60000;

    let allSuccess = true;
    for (let q of qDataList) {
      if (!isEnabled || isManualMode) { isRunning = false; return; }
      try {
        const indices = await AIProviders.ask(q.qText, q.choices.map(c => c.text), q.isMulti);
        if (!indices || indices.length === 0) { allSuccess = false; continue; }
        let pickedAny = false;
        indices.forEach((idx) => { if (q.choices[idx] && pickChoice(q.choices[idx])) pickedAny = true; });
        if (!pickedAny) { allSuccess = false; continue; }
        await new Promise(r => setTimeout(r, ANSWER_WAIT));
      } catch (_) {
        allSuccess = false;
      }
    }

    if (!allSuccess || !isEnabled || isManualMode) { isRunning = false; return; }
    for (let q of qDataList) {
      const hasInputs = q.choices.some(c => c.input);
      if (hasInputs && !q.choices.some(c => c.input && c.input.checked)) { isRunning = false; return; }
    }

    await new Promise(r => setTimeout(r, NEXT_WAIT));
    if (isEnabled && !isManualMode) clickNextButton();
    isRunning = false;
  }

  setInterval(solveGDQP, 2000);
})();
