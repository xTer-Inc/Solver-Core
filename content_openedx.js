(function () {
  let isEnabled = true;
  let isManualMode = false;
  let toggleHotkey = 'Ctrl+Q';
  let isWorking = false;
  const completedBlocks = new WeakSet();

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

  function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  function clickInput(input) {
    if (!input) return;
    input.click();
    input.checked = true;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function findSubmitBtn(wrapper) {
    return wrapper.querySelector('button.submit, button[data-value="Submit"], input.submit') ||
      Array.from(wrapper.querySelectorAll('button')).find(b => {
        const t = (b.innerText || '').toLowerCase().trim();
        return t === 'gửi' || t === 'submit' || t === 'nộp bài' || t.includes('gửi');
      });
  }

  function findShowAnswerBtn(wrapper) {
    return wrapper.querySelector('button.show, button[data-value="Show"]') ||
      Array.from(wrapper.querySelectorAll('button')).find(b => {
        const t = (b.innerText || '').toLowerCase().trim();
        return t.includes('xem đáp án') || t.includes('show answer') || t.includes('hiển thị đáp án');
      });
  }

  function isProblemCorrect(wrapper) {
    if (wrapper.querySelector('.wrapper-problem-response .correct, .indicator-container .correct, .status.correct')) {
      return true;
    }
    const statusText = (wrapper.querySelector('.problem-progress, .status, .notification')?.innerText || '').toLowerCase();
    return statusText.includes('correct') && !statusText.includes('incorrect');
  }

  function isProblemIncorrect(wrapper) {
    if (wrapper.querySelector('.wrapper-problem-response .incorrect, .indicator-container .incorrect, .status.incorrect')) {
      return true;
    }
    const statusText = (wrapper.querySelector('.problem-progress, .status, .notification')?.innerText || '').toLowerCase();
    return statusText.includes('incorrect') || statusText.includes('không đúng') || statusText.includes('sai');
  }

  function extractQuestionData(wrapper) {
    const qEl = wrapper.querySelector('.problem-header, legend, .wrapper-problem-response p, .problem p');
    const qText = qEl ? qEl.innerText.trim() : '';
    const choiceContainers = wrapper.querySelectorAll('.wrapper-problem-response .field, .choicegroup label, .checkboxgroup label');
    const choices = [];
    const seen = new Set();

    choiceContainers.forEach(el => {
      const input = el.querySelector('input[type="radio"], input[type="checkbox"]');
      if (!input || seen.has(input)) return;
      seen.add(input);
      const label = el.closest('label') || el.querySelector('label') || el;
      const text = (label.innerText || '').trim();
      if (text) choices.push({ text, input, element: label });
    });

    const isMulti = choices.some(c => c.input.type === 'checkbox');
    return { qText, choices, isMulti };
  }

  // Đọc đáp án đúng từ DOM sau khi bấm nút "Xem đáp án" (Open edX chuẩn)
  function getCorrectIndicesFromSolution(wrapper, choices) {
    const matched = [];
    choices.forEach((c, idx) => {
      const field = c.input.closest('.field, .choicegroup-label, label, div');
      if (field && (field.classList.contains('correct') || field.querySelector('.status.correct, .icon.fa-check'))) {
        matched.push(idx);
      }
    });
    if (matched.length > 0) return matched;

    const solutionEl = wrapper.querySelector('.solution, .detailed-solution');
    if (!solutionEl) return [];
    const solText = solutionEl.innerText.toLowerCase();

    choices.forEach((c, idx) => {
      const cleanChoice = c.text.toLowerCase().trim();
      if (cleanChoice && solText.includes(cleanChoice)) {
        matched.push(idx);
      }
    });
    return matched;
  }

  async function processProblem(wrapper) {
    if (!isEnabled || completedBlocks.has(wrapper)) return;

    const data = extractQuestionData(wrapper);
    if (!data.qText || data.choices.length < 2) return;

    const submitBtn = findSubmitBtn(wrapper);
    if (!submitBtn) return;

    const cfg = await chrome.storage.sync.get(['delays']);
    const ANSWER_WAIT = cfg.delays ? Math.min(cfg.delays.answer, 3000) : 1500;

    // 1. Nếu chưa có kết quả đúng/sai -> hỏi AI chọn đáp án và nhấn Gửi
    if (!isProblemCorrect(wrapper) && !isProblemIncorrect(wrapper)) {
      if (isManualMode) return;
      try {
        const indices = await AIProviders.ask(data.qText, data.choices.map(c => c.text), data.isMulti);
        if (!isEnabled || !indices || indices.length === 0) return;

        indices.forEach(idx => {
          if (data.choices[idx]) clickInput(data.choices[idx].input);
        });

        await sleep(ANSWER_WAIT);
        if (!isEnabled) return;
        submitBtn.click();
        await sleep(2500);
      } catch (_) {
        return;
      }
    }

    // 2. Nếu đúng -> đánh dấu hoàn thành
    if (isProblemCorrect(wrapper)) {
      completedBlocks.add(wrapper);
      return;
    }

    // 3. Nếu sai -> nhấn nút "Xem đáp án", đọc đáp án đúng, chọn lại và tự động Gửi
    if (isProblemIncorrect(wrapper)) {
      const showBtn = findShowAnswerBtn(wrapper);
      if (showBtn && !showBtn.disabled) {
        showBtn.click();
        await sleep(1200);
      }

      // Đọc đáp án từ nút "Xem đáp án" (nếu có)
      let correctIndices = getCorrectIndicesFromSolution(wrapper, data.choices);

      // Nếu không bóc được từ solution text thì hỏi lại AI kèm thông tin solution
      if (correctIndices.length === 0) {
        const solutionText = wrapper.querySelector('.solution, .detailed-solution')?.innerText.trim() || '';
        const promptQ = solutionText
          ? `${data.qText}\n(Gợi ý từ đáp án hệ thống: ${solutionText})`
          : data.qText;
        try {
          correctIndices = await AIProviders.ask(promptQ, data.choices.map(c => c.text), data.isMulti);
        } catch (_) {}
      }

      if (!correctIndices || correctIndices.length === 0) return;

      // Bỏ chọn các checkbox cũ nếu là multi-choice
      if (data.isMulti) {
        data.choices.forEach((c, idx) => {
          const shouldCheck = correctIndices.includes(idx);
          if (c.input.checked !== shouldCheck) {
            c.input.click();
            c.input.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      } else if (data.choices[correctIndices[0]]) {
        clickInput(data.choices[correctIndices[0]].input);
      }

      await sleep(800);
      const retrySubmit = findSubmitBtn(wrapper);
      if (retrySubmit && !retrySubmit.disabled && isEnabled) {
        retrySubmit.click();
        await sleep(2000);
      }
      completedBlocks.add(wrapper);
    }
  }

  async function scanPage() {
    if (!isEnabled || isWorking) return;
    const wrappers = document.querySelectorAll('.problems-wrapper');
    if (wrappers.length === 0) return;

    isWorking = true;
    try {
      for (const w of wrappers) {
        if (!isEnabled) break;
        if (!completedBlocks.has(w)) {
          await processProblem(w);
        }
      }
    } finally {
      isWorking = false;
    }
  }

  setInterval(scanPage, 2500);
})();
