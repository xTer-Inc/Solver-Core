(function () {
  let isManualMode = false;
  let isCorrecting = false;

  chrome.storage.sync.get(['manualMode']).then(cfg => {
    isManualMode = !!cfg.manualMode;
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'config' && msg.data) {
      isManualMode = !!msg.data.manualMode;
    }
  });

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

  // CHẾ ĐỘ CHẠY ẨN THỦ CÔNG
  document.addEventListener('click', async (e) => {
    if (!isManualMode || isCorrecting) return;

    const labels = Array.from(document.querySelectorAll('.answer-item, .answer-content label, [class*="answer"] label'));
    const userPickedIdx = labels.findIndex(el => el === e.target || el.contains(e.target));
    if (userPickedIdx === -1) return;

    const q = getQuestion();
    if (!q || q.choices.length < 2) return;

    isCorrecting = true;
    try {
      const indices = await AIProviders.ask(q.question, q.choices, false);
      if (!indices || indices.length === 0) return;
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
    if (isManualMode) return;
    var q = getQuestion();
    if (!q || q.choices.length < 2) return;
    
    const cfg = await chrome.storage.sync.get(['delays']);
    const ANSWER_WAIT = cfg.delays ? cfg.delays.answer : 15000;
    const NEXT_WAIT = cfg.delays ? cfg.delays.next : 60000;

    try {
      var indices = await AIProviders.ask(q.question, q.choices, false);
      if (!indices || indices.length === 0 || isManualMode) return;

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
      if (isManualMode) return;
      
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
    if (isManualMode) return;
    var q = getQuestion();
    if (q && q.question !== lastQ) {
      lastQ = q.question;
      solveAzota();
    }
  }, 2000);
})();
