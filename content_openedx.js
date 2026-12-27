(function () {
  let isEnabled = true;
  let isManualMode = false;
  let toggleHotkey = 'Ctrl+Q';
  let isWorking = false;
  let hasAdvanced = false;
  let currentUnitKey = location.href;
  let scanTimer = null;

  let videoCues = [];
  const visitedCues = new Set();

  const completedProblemIds = new Set();
  const retriedProblemIds = new Set();
  const failedAttempts = new Map();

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
        scanTimer = setInterval(scanPage, 2000);
        scanPage();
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

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.type !== 'INVIDEO_QUIZ_CUES') return;
    if (Array.isArray(e.data.cues) && e.data.cues.length > 0) {
      videoCues = Array.from(new Set([...videoCues, ...e.data.cues])).sort((a, b) => a - b);
    }
  });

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

  function getProblemId(wrapper, index) {
    return wrapper.getAttribute('data-problem-id') || wrapper.id || `problem_idx_${index}`;
  }

  function clickInput(input) {
    if (!input) return;
    input.click();
    input.checked = true;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function findSubmitBtn(wrapper) {
    return wrapper.querySelector('button.submit, button[data-value="Gửi"], button[data-value="Submit"]') ||
      Array.from(wrapper.querySelectorAll('button')).find(b => {
        const t = (b.innerText || '').toLowerCase().trim();
        return t === 'gửi' || t === 'submit' || t === 'nộp bài';
      });
  }

  function findShowAnswerBtn(wrapper) {
    return wrapper.querySelector('button.show, button[data-value="Show"]') ||
      Array.from(wrapper.querySelectorAll('button')).find(b => {
        const t = (b.innerText || '').toLowerCase().trim();
        return t.includes('xem đáp án') || t.includes('show answer');
      });
  }

  function isProblemCorrect(wrapper) {
    const score = parseFloat(wrapper.getAttribute('data-problem-score'));
    const total = parseFloat(wrapper.getAttribute('data-problem-total-possible'));
    if (!Number.isNaN(score) && !Number.isNaN(total) && total > 0 && score >= total) {
      return true;
    }
    return !!wrapper.querySelector('.status.correct, .choicegroup_correct');
  }

  function isProblemIncorrect(wrapper) {
    return !!wrapper.querySelector('.status.incorrect, .choicegroup_incorrect');
  }

  function isProblemAlreadyAttempted(wrapper) {
    if (isProblemCorrect(wrapper)) return true;
    const attempts = parseInt(wrapper.getAttribute('data-attempts-used') || '0', 10);
    if (!Number.isNaN(attempts) && attempts > 0) return true;
    const rawScore = wrapper.getAttribute('data-problem-score');
    if (rawScore !== null && rawScore !== '' && rawScore !== 'None') return true;
    if (wrapper.querySelector('input.submitted, .status.correct, .status.incorrect, .choicegroup_correct, .choicegroup_incorrect')) {
      return true;
    }
    const submitBtn = findSubmitBtn(wrapper);
    if (!submitBtn || submitBtn.disabled) return true;
    return false;
  }

  function extractQuestionData(wrapper) {
    const qEl = wrapper.querySelector('.wrapper-problem-response p, .problem p, legend');
    const qText = qEl ? qEl.innerText.trim() : '';
    const fieldEls = wrapper.querySelectorAll('.wrapper-problem-response .field');
    const choices = [];
    const seen = new Set();

    fieldEls.forEach(field => {
      const input = field.querySelector('input[type="radio"], input[type="checkbox"]');
      if (!input || seen.has(input)) return;
      seen.add(input);
      const label = field.querySelector('label') || field;
      const text = (label.innerText || '').trim();
      if (text) choices.push({ text, input, label, field });
    });

    const isMulti = choices.some(c => c.input.type === 'checkbox');
    return { qText, choices, isMulti };
  }

  function getCorrectIndicesFromDOM(wrapper, choices) {
    const matched = [];
    choices.forEach((c, idx) => {
      if (
        c.label.classList.contains('choicegroup_correct') ||
        c.field.classList.contains('correct') ||
        c.field.querySelector('.status.correct, .choicegroup_correct')
      ) {
        matched.push(idx);
      }
    });
    if (matched.length > 0) return matched;

    const solutionEl = wrapper.querySelector('.solution, .detailed-solution');
    if (!solutionEl) return [];
    const solText = solutionEl.innerText.toLowerCase();
    choices.forEach((c, idx) => {
      const cleanChoice = c.text.toLowerCase().trim();
      if (cleanChoice && solText.includes(cleanChoice)) matched.push(idx);
    });
    return matched;
  }

  async function processProblem(wrapper, index) {
    if (!isEnabled) return;
    const pid = getProblemId(wrapper, index);
    if (completedProblemIds.has(pid)) return;

    if (isProblemAlreadyAttempted(wrapper)) {
      completedProblemIds.add(pid);
      return;
    }

    const tries = failedAttempts.get(pid) || 0;
    if (tries >= 2) {
      completedProblemIds.add(pid);
      return;
    }

    const data = extractQuestionData(wrapper);
    if (!data.qText || data.choices.length < 2) return;

    const submitBtn = findSubmitBtn(wrapper);
    if (!submitBtn || submitBtn.disabled) {
      completedProblemIds.add(pid);
      return;
    }

    const cfg = await chrome.storage.sync.get(['delays']);
    const ANSWER_WAIT = cfg.delays ? Math.min(cfg.delays.answer, 2000) : 1000;

    if (!isManualMode) {
      failedAttempts.set(pid, tries + 1);
      try {
        const indices = await AIProviders.ask(data.qText, data.choices.map(c => c.text), data.isMulti);
        if (!isEnabled || !indices || indices.length === 0) return;

        indices.forEach(idx => {
          if (data.choices[idx]) clickInput(data.choices[idx].input);
        });

        await sleep(ANSWER_WAIT);
        if (!isEnabled) return;
        const freshSubmit = findSubmitBtn(wrapper);
        if (freshSubmit && !freshSubmit.disabled) {
          freshSubmit.click();
          await sleep(2500);
        }
      } catch (_) {
        return;
      }
    } else {
      return;
    }

    if (!isEnabled) return;

    const freshWrapper = document.querySelector(`[data-problem-id="${pid}"]`) || wrapper;
    if (isProblemCorrect(freshWrapper)) {
      completedProblemIds.add(pid);
      return;
    }

    if (isProblemIncorrect(freshWrapper) && !retriedProblemIds.has(pid)) {
      retriedProblemIds.add(pid);
      failedAttempts.set(pid, (failedAttempts.get(pid) || 0) + 1);

      const showBtn = findShowAnswerBtn(freshWrapper);
      if (showBtn && !showBtn.disabled) {
        showBtn.click();
        await sleep(1000);
      }
      if (!isEnabled) return;

      const freshData = extractQuestionData(freshWrapper);
      let correctIndices = getCorrectIndicesFromDOM(freshWrapper, freshData.choices);

      if (correctIndices.length === 0) {
        const solutionText = freshWrapper.querySelector('.solution, .detailed-solution')?.innerText.trim() || '';
        const promptQ = solutionText
          ? `${freshData.qText}\n(Gợi ý từ hệ thống: ${solutionText})`
          : freshData.qText;
        try {
          correctIndices = await AIProviders.ask(promptQ, freshData.choices.map(c => c.text), freshData.isMulti);
        } catch (_) {}
      }

      if (!isEnabled) return;

      if (correctIndices && correctIndices.length > 0) {
        if (freshData.isMulti) {
          freshData.choices.forEach((c, idx) => {
            const shouldCheck = correctIndices.includes(idx);
            if (c.input.checked !== shouldCheck) {
              c.input.click();
              c.input.dispatchEvent(new Event('change', { bubbles: true }));
            }
          });
        } else if (freshData.choices[correctIndices[0]]) {
          clickInput(freshData.choices[correctIndices[0]].input);
        }

        await sleep(700);
        const retrySubmit = findSubmitBtn(freshWrapper);
        if (retrySubmit && !retrySubmit.disabled && isEnabled) {
          retrySubmit.click();
          await sleep(3000);
        }
      }

      completedProblemIds.add(pid);
    }
  }

  async function jumpToNextCue(video) {
    if (!video || !video.duration || !isEnabled) return false;
    video.muted = true;
    video.playbackRate = 4;

    const nextCue = videoCues.find(t => t > 0 && t < video.duration && !visitedCues.has(t));
    if (nextCue !== undefined) {
      visitedCues.add(nextCue);
      video.currentTime = Math.max(0, nextCue - 1.5);
      await video.play().catch(() => {});
      await sleep(3000);
      return true;
    }
    return false;
  }

  function clickNextUnit() {
    if (hasAdvanced || !isEnabled || isManualMode) return;
    const nextBtn = document.querySelector('button.sequence-nav-button.button-next, a.next-btn, .sequence-nav-button.button-next');
    if (nextBtn && !nextBtn.disabled && !nextBtn.classList.contains('disabled')) {
      hasAdvanced = true;
      nextBtn.click();
    }
  }

  function checkUnitChanged() {
    const unitTitle = document.querySelector('.unit-title')?.innerText?.trim() || '';
    const unitId = document.querySelector('[data-block-type="vertical"]')?.getAttribute('data-usage-id') || '';
    const newKey = `${location.pathname}|${unitId}|${unitTitle}`;

    if (newKey !== currentUnitKey && (unitId || unitTitle)) {
      currentUnitKey = newKey;
      hasAdvanced = false;
      videoCues = [];
      visitedCues.clear();
      completedProblemIds.clear();
      retriedProblemIds.clear();
      failedAttempts.clear();
    }
  }

  async function scanPage() {
    if (!isEnabled || isWorking) return;
    checkUnitChanged();

    isWorking = true;
    try {
      const wrappers = Array.from(document.querySelectorAll('.problems-wrapper'));
      for (let i = 0; i < wrappers.length; i++) {
        if (!isEnabled) break;
        const pid = getProblemId(wrappers[i], i);
        if (!completedProblemIds.has(pid)) {
          await processProblem(wrappers[i], i);
        }
      }

      if (isManualMode || !isEnabled) return;

      const allCurrentDone = wrappers.length === 0 || wrappers.every((w, i) => {
        const pid = getProblemId(w, i);
        return completedProblemIds.has(pid) || isProblemAlreadyAttempted(w);
      });
      if (!allCurrentDone) return;

      const video = document.querySelector('video');
      if (video && video.duration) {
        const jumped = await jumpToNextCue(video);
        if (jumped) return;

        if (video.currentTime < video.duration - 2 && isEnabled) {
          video.muted = true;
          video.playbackRate = 4;
          video.currentTime = Math.max(0, video.duration - 1.5);
          await video.play().catch(() => {});
          await sleep(2500);
        }
      }

      await sleep(1000);
      clickNextUnit();
    } finally {
      isWorking = false;
    }
  }
})();
