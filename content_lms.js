(function () {
  const processingQuestions = new WeakSet();
  const correctedInputs = new WeakSet();
  let isManualMode = false;

  chrome.storage.sync.get(['manualMode']).then(cfg => {
    isManualMode = !!cfg.manualMode;
    if (!isManualMode) {
      setTimeout(solvePage, 2000);
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'config' && msg.data) {
      isManualMode = !!msg.data.manualMode;
    }
  });

  // CHẾ ĐỘ CHẠY ẨN THỦ CÔNG: chỉ bắt sự kiện khi người dùng tự click chọn đáp án
  document.addEventListener('change', async (e) => {
    if (!isManualMode) return;
    const target = e.target;
    if (!target || (target.type !== 'radio' && target.type !== 'checkbox')) return;
    if (correctedInputs.has(target)) return; // tránh vòng lặp khi tool tự click sửa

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
      if (!indices || indices.length === 0) return;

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
        // Multi-choice: bỏ tick câu sai và tick câu đúng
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
      // Chạy ẩn hoàn toàn, không hiện lỗi lên web
    } finally {
      processingQuestions.delete(root);
    }
  }, true);

  // CHẾ ĐỘ TỰ ĐỘNG CŨ (khi tắt manualMode)
  async function solvePage() {
    if (isManualMode) return;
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
      const answerBlocks = root.querySelectorAll('.answer .r0, .answer .r1');
      
      answerBlocks.forEach((block) => {
        const input = block.querySelector('input[type="radio"], input[type="checkbox"]');
        const text = block.querySelector('.flex-fill')?.innerText.trim() || block.innerText.trim();
        choices.push({ text, input });
      });

      const isMulti = root.querySelectorAll('input[type="checkbox"]').length >= 2;
      qDataList.push({ root, qText, choices, isMulti, isReview });
    });

    let allSuccess = true;

    for (let q of qDataList) {
      if (isManualMode) return;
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

        q.success = true;

        if (!q.isReview) {
           await new Promise(r => setTimeout(r, ANSWER_WAIT)); 
        } else {
           await new Promise(r => setTimeout(r, 1500)); 
        }
        
      } catch (e) { 
        console.error('AI Error:', e); 
        allSuccess = false;
      }
    }

    if (isManualMode) return;

    const isSubmitted = document.querySelector('.state')?.innerText.includes('Correct') || document.querySelector('.state')?.innerText.includes('Incorrect') || document.querySelector('.state')?.innerText.includes('Đúng') || document.querySelector('.state')?.innerText.includes('Sai');
    
    if (!isSubmitted) {
      if (!allSuccess) return;

      const allQuestions = document.querySelectorAll('.que');
      let allAnswered = true;
      for (let q of allQuestions) {
        if (q.querySelectorAll('input[type="radio"]:checked, input[type="checkbox"]:checked').length === 0) {
           allAnswered = false;
           break;
        }
      }

      if (!allAnswered) return;

      await new Promise(r => setTimeout(r, NEXT_WAIT));
      if (isManualMode) return;
      
      const nextBtn = document.querySelector('input[name="next"]');
      if (nextBtn) {
         nextBtn.click();
         nextBtn.dispatchEvent(new Event('click', { bubbles: true }));
      }
    }
  }
})();
