(function () {
  const processingQuestions = new WeakSet();
  const correctedInputs = new WeakSet();
  let isManualMode = false;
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
    if (isEnabled && !isManualMode) {
      setTimeout(solvePage, 2000);
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'config' && msg.data) {
      isManualMode = !!msg.data.manualMode;
      isEnabled = msg.data.extensionEnabled !== false;
      if (msg.data.toggleHotkey) toggleHotkey = msg.data.toggleHotkey;
    }
  });

  // Lắng nghe phím tắt tùy chỉnh để bật/tắt nhanh extension (mặc định Ctrl+Q)
  document.addEventListener('keydown', (e) => {
    const combo = formatHotkeyEvent(e);
    if (!combo || combo.toLowerCase() !== toggleHotkey.toLowerCase()) return;
    e.preventDefault();
    e.stopPropagation();
    isEnabled = !isEnabled;
    chrome.storage.sync.set({ extensionEnabled: isEnabled });
  }, true);

  // CHẾ ĐỘ CHẠY ẨN THỦ CÔNG
  document.addEventListener('change', async (e) => {
    if (!isEnabled || !isManualMode) return;
    const target = e.target;
    if (!target || (target.type !== 'radio' && target.type !== 'checkbox')) return;
    if (correctedInputs.has(target)) return;

    const root = target.closest('.que');
    if (!root || processingQuestions.has(root)) return;

    const qText = root.querySelector('.qtext')?.innerText.trim();
    if (!qText) return;

    const choices = [];
    const answerBlocks = root.querySelectorAll('.answer .r0, .answer .r1');
    answerBlocks.forEach((block) => {
      const input = block.querySelector('input[type="radio"], input[type="checkbox"]');
      const text = block.querySelector('.flex-fill')?.innerText.trim() || block.innerText.trim();
      if (input) choices.push({ text, input });
    });

    if (choices.length < 2) return;
    const isMulti = root.querySelectorAll('input[type="checkbox"]').length >= 2;

    processingQuestions.add(root);
    try {
      const indices = await AIProviders.ask(qText, choices.map(c => c.text), isMulti);
      if (!isEnabled || !indices || indices.length === 0) return;

      const userPickedIdx = choices.findIndex(c => c.input === target);
      if (!isMulti) {
        const correctIdx = indices[0];
        if (userPickedIdx !== -1 && userPickedIdx !== correctIdx && choices[correctIdx]) {
          const correctInput = choices[correctIdx].input;
          correctedInputs.add(correctInput);
          correctInput.click();
          correctInput.checked = true;
          correctInput.dispatchEvent(new Event('change', { bubbles: true }));
          setTimeout(() => correctedInputs.delete(correctInput), 500);
        }
      } else {
        choices.forEach((c, idx) => {
          const shouldCheck = indices.includes(idx);
          if (c.input.checked !== shouldCheck) {
            correctedInputs.add(c.input);
            c.input.click();
            c.input.checked = shouldCheck;
            c.input.dispatchEvent(new Event('change', { bubbles: true }));
            setTimeout(() => correctedInputs.delete(c.input), 500);
          }
        });
      }
    } catch (_) {
    } finally {
      processingQuestions.delete(root);
    }
  }, true);

  async function solvePage() {
    if (!isEnabled || isManualMode) return;
    const questions = document.querySelectorAll('.que');
    if (questions.length === 0) return;

    const cfg = await chrome.storage.sync.get(['delays']);
    const ANSWER_WAIT = cfg.delays ? cfg.delays.answer : 15000;
    const NEXT_WAIT = cfg.delays ? cfg.delays.next : 60000;

    const qDataList = [];
    questions.forEach((root) => {
      const qText = root.querySelector('.qtext')?.innerText.trim();
      if (!qText) return;
      const state = root.querySelector('.state')?.innerText.trim() || '';
      const isReview = state === 'Correct' || state === 'Incorrect' || state === 'Đúng' || state === 'Sai';
      if (isReview && (state.includes('Correct') || state.includes('Đúng'))) return;

      const choices = [];
      root.querySelectorAll('.answer .r0, .answer .r1').forEach((block) => {
        const input = block.querySelector('input[type="radio"], input[type="checkbox"]');
        const text = block.querySelector('.flex-fill')?.innerText.trim() || block.innerText.trim();
        choices.push({ text, input });
      });

      const isMulti = root.querySelectorAll('input[type="checkbox"]').length >= 2;
      qDataList.push({ root, qText, choices, isMulti, isReview });
    });

    let allSuccess = true;
    for (let q of qDataList) {
      if (!isEnabled || isManualMode) return;
      try {
        const indices = await AIProviders.ask(q.qText, q.choices.map(c => c.text), q.isMulti);
        if (!indices || indices.length === 0) {
          allSuccess = false;
          continue;
        }
        indices.forEach(idx => {
          if (q.choices[idx] && q.choices[idx].input) {
            const input = q.choices[idx].input;
            input.click();
            input.dispatchEvent(new Event('change', { bubbles: true }));
            input.checked = true;
          }
        });
        await new Promise(r => setTimeout(r, q.isReview ? 1500 : ANSWER_WAIT));
      } catch (e) {
        allSuccess = false;
      }
    }

    if (!isEnabled || isManualMode) return;
    const isSubmitted = document.querySelector('.state')?.innerText.includes('Correct') || document.querySelector('.state')?.innerText.includes('Incorrect') || document.querySelector('.state')?.innerText.includes('Đúng') || document.querySelector('.state')?.innerText.includes('Sai');
    if (!isSubmitted) {
      if (!allSuccess) return;
      const allQuestions = document.querySelectorAll('.que');
      for (let q of allQuestions) {
        if (q.querySelectorAll('input[type="radio"]:checked, input[type="checkbox"]:checked').length === 0) return;
      }
      await new Promise(r => setTimeout(r, NEXT_WAIT));
      if (!isEnabled || isManualMode) return;
      const nextBtn = document.querySelector('input[name="next"]');
      if (nextBtn) {
        nextBtn.click();
        nextBtn.dispatchEvent(new Event('click', { bubbles: true }));
      }
    }
  }
})();
