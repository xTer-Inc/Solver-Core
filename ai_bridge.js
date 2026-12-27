window.AIProviders = (function () {
  function parseIndices(rawText, maxCount) {
    if (!rawText) return [];
    const cleaned = rawText.trim();
    const jsonMatch = cleaned.match(/\[[\s\d,]+\]/);
    if (jsonMatch) {
      try {
        const arr = JSON.parse(jsonMatch[0]);
        if (Array.isArray(arr)) {
          return arr.map(Number).filter(n => !Number.isNaN(n) && n >= 0 && n < maxCount);
        }
      } catch (_) {}
    }
    const nums = cleaned.match(/\d+/g);
    if (nums) {
      return [...new Set(nums.map(Number).filter(n => !Number.isNaN(n) && n >= 0 && n < maxCount))];
    }
    return [];
  }

  function buildPrompt(question, choices, isMulti) {
    const letters = choices.map((c, idx) => `${idx}: ${c}`).join('\n');
    const rule = isMulti
      ? 'Chọn TẤT CẢ các đáp án đúng. Chỉ trả về mảng JSON chứa chỉ số (bắt đầu từ 0), ví dụ: [0, 2]. Không giải thích.'
      : 'Chọn 1 đáp án đúng nhất. Chỉ trả về mảng JSON chứa 1 chỉ số (bắt đầu từ 0), ví dụ: [1]. Không giải thích.';
    return `Câu hỏi:\n${question}\n\nCác lựa chọn:\n${letters}\n\n${rule}`;
  }

  function callViaBackground(url, options) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ type: 'fetchAI', url, options }, (resp) => {
        if (chrome.runtime.lastError) {
          return reject(new Error(chrome.runtime.lastError.message));
        }
        if (!resp || !resp.ok) {
          return reject(new Error(resp?.error || `HTTP ${resp?.status || 'ERR'}`));
        }
        resolve(resp.text);
      });
    });
  }

  async function ask(question, choices, isMulti = false) {
    const cfg = await chrome.storage.sync.get(['provider', 'apiKey', 'model']);
    const provider = cfg.provider || 'gemini';
    const apiKey = (cfg.apiKey || '').trim();
    const model = (cfg.model || '').trim() || 'gemini-3.1-flash-lite';
    if (!apiKey) throw new Error('Missing API Key');

    const prompt = buildPrompt(question, choices, isMulti);
    let replyText = '';

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1 }
      };
      const raw = await callViaBackground(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const json = JSON.parse(raw);
      replyText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (provider === 'openai') {
      const url = 'https://api.openai.com/v1/chat/completions';
      const body = {
        model: model || 'gpt-4o-mini',
        temperature: 0.1,
        messages: [{ role: 'user', content: prompt }]
      };
      const raw = await callViaBackground(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(body)
      });
      const json = JSON.parse(raw);
      replyText = json?.choices?.[0]?.message?.content || '';
    } else if (provider === 'anthropic') {
      const url = 'https://api.anthropic.com/v1/messages';
      const body = {
        model: model || 'claude-3-5-haiku-latest',
        max_tokens: 128,
        temperature: 0.1,
        messages: [{ role: 'user', content: prompt }]
      };
      const raw = await callViaBackground(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(body)
      });
      const json = JSON.parse(raw);
      replyText = json?.content?.[0]?.text || '';
    }

    return parseIndices(replyText, choices.length);
  }

  async function testConnection() {
    const res = await ask('1 + 1 bằng mấy?', ['1', '2', '3', '4'], false);
    return res.length > 0 && res[0] === 1;
  }

  return { ask, testConnection };
})();
