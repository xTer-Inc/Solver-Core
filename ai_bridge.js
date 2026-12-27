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
        if (!resp) {
          return reject(new Error('Không nhận được phản hồi từ background.'));
        }
        if (!resp.ok) {
          let detail = resp.error || `HTTP ${resp.status || 'ERR'}`;
          try {
            const errJson = JSON.parse(resp.text || '{}');
            detail = errJson?.error?.message || detail;
          } catch (_) {}
          return reject(new Error(detail));
        }
        resolve(resp.text);
      });
    });
  }

  async function callRaw(prompt, overrideCfg = null) {
    const cfg = overrideCfg || await chrome.storage.sync.get(['provider', 'apiKey', 'model']);
    const provider = cfg.provider || 'gemini';
    const apiKey = (cfg.apiKey || '').trim();
    const model = (cfg.model || '').trim() || 'gemini-3.1-flash-lite';
    if (!apiKey) throw new Error('Chưa nhập API Key.');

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
      return json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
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
      return json?.choices?.[0]?.message?.content || '';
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
      return json?.content?.[0]?.text || '';
    }
    throw new Error('Provider không hợp lệ.');
  }

  async function ask(question, choices, isMulti = false) {
    const prompt = buildPrompt(question, choices, isMulti);
    const replyText = await callRaw(prompt);
    return parseIndices(replyText, choices.length);
  }

  async function testConnection(overrideCfg = null) {
    const reply = await callRaw('2 + 2 bằng mấy? Chỉ trả lời đúng 1 con số.', overrideCfg);
    const cleaned = (reply || '').trim();
    if (cleaned.includes('4')) {
      return { ok: true, message: 'OK (2 + 2 = 4)' };
    }
    return { ok: false, message: `Phản hồi lạ: ${cleaned || '(rỗng)'}` };
  }

  return { ask, testConnection };
})();
