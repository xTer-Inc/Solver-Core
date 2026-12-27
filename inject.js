// === BẮT MỐC THỜI GIAN INVIDEOQUIZ_V2 CHO CBCC OPEN EDX ===
(function () {
  if (!location.hostname.includes('cbcc.binhdanhocvuso.gov.vn')) return;

  const detectedCues = new Set();

  function emitCues() {
    const sorted = Array.from(detectedCues).sort((a, b) => a - b);
    window.postMessage({ type: 'INVIDEO_QUIZ_CUES', cues: sorted }, '*');
  }

  function extractTimesFromText(text) {
    if (!text || typeof text !== 'string') return;
    const regex = /"(?:time|timestamp|cue|display_time|show_at|at|second|seconds)"\s*:\s*(\d+(?:\.\d+)?)/gi;
    let match;
    let found = false;
    while ((match = regex.exec(text)) !== null) {
      const val = Math.floor(parseFloat(match[1]));
      if (!Number.isNaN(val) && val > 5 && val < 10800) {
        if (!detectedCues.has(val)) {
          detectedCues.add(val);
          found = true;
        }
      }
    }
    if (found) emitCues();
  }

  function scanDOM() {
    document.querySelectorAll('script, [data-problem-map], [data-metadata], [data-config]').forEach(el => {
      const raw = (el.textContent || '') + ' ' +
        (el.getAttribute && (el.getAttribute('data-problem-map') || el.getAttribute('data-metadata') || el.getAttribute('data-config') || ''));
      if (raw.includes('invideoquiz') || raw.includes('problem') || raw.includes('timestamp') || raw.includes('time')) {
        extractTimesFromText(raw);
      }
    });
  }

  const origFetch = window.fetch;
  if (origFetch) {
    window.fetch = async function (...args) {
      const res = await origFetch.apply(this, args);
      try {
        const clone = res.clone();
        clone.text().then(text => {
          if (text.includes('problem') || text.includes('invideoquiz') || text.includes('timestamp')) {
            extractTimesFromText(text);
          }
        }).catch(() => {});
      } catch (_) {}
      return res;
    };
  }

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...args) {
    this.addEventListener('load', function () {
      try {
        const text = this.responseText || '';
        if (text.includes('problem') || text.includes('invideoquiz') || text.includes('timestamp')) {
          extractTimesFromText(text);
        }
      } catch (_) {}
    });
    return origOpen.apply(this, args);
  };

  setInterval(() => {
    scanDOM();
    if (detectedCues.size > 0) emitCues();
  }, 2000);
})();
