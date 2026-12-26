const CHATGPT_PATHS = ['/backend-api/conversation', '/backend-api/f/conversation'];

function browserTarget(value) {
  const url = new URL(value, globalThis.location?.origin || 'https://chatgpt.com');
  const host = url.hostname.toLowerCase();
  if ((host === 'chatgpt.com' || host === 'www.chatgpt.com') && CHATGPT_PATHS.includes(url.pathname)) return 'chatgpt';
  if ((host === 'kimi.com' || host === 'www.kimi.com') && /\/api\/(chat|conversation)\//.test(url.pathname) && /(completion|stream|message)/.test(url.pathname)) return 'kimi';
  return null;
}

function maskString(text, mask) {
  if (typeof text !== 'string' || !text) throw new Error('Пустое сообщение не требует маскирования.');
  return mask(text);
}

async function maskBrowserPayload(text, target, mask) {
  let payload;
  try { payload = JSON.parse(text); } catch { throw new Error('Неподдерживаемый запрос браузерного чата.'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Неподдерживаемый запрос браузерного чата.');
  if (target === 'chatgpt') {
    if (!Array.isArray(payload.messages) || !payload.messages.length) throw new Error('В запросе ChatGPT нет сообщений.');
    const messages = [];
    for (const message of payload.messages) {
      if (!message || typeof message !== 'object' || !message.content || !Array.isArray(message.content.parts)) throw new Error('Неподдерживаемая структура сообщения ChatGPT.');
      const parts = [];
      for (const part of message.content.parts) {
        if (typeof part !== 'string') throw new Error('Вложения ChatGPT пока блокируются.');
        parts.push(await maskString(part, mask));
      }
      messages.push({ ...message, content: { ...message.content, parts } });
    }
    return JSON.stringify({ ...payload, messages });
  }
  const result = { ...payload };
  let found = false;
  for (const key of ['content', 'message', 'prompt', 'text', 'query']) {
    if (typeof result[key] === 'string' && result[key]) {
      result[key] = await maskString(result[key], mask);
      found = true;
    }
  }
  if (Array.isArray(result.messages)) {
    const messages = [];
    for (const message of result.messages) {
      if (!message || typeof message.content !== 'string') throw new Error('Неподдерживаемая структура сообщения Kimi.');
      messages.push({ ...message, content: await maskString(message.content, mask) });
    }
    result.messages = messages;
    found = true;
  }
  if (!found) throw new Error('Не найден текст сообщения Kimi; отправка заблокирована.');
  return JSON.stringify(result);
}

function installBrowserFetch({ originalFetch, mask, restore, target = browserTarget }) {
  return async function privacyFetch(input, init) {
    const request = new Request(input, init);
    if (request.method.toUpperCase() !== 'POST' || !target(request.url)) return originalFetch(input, init);
    if (request.headers.get('Content-Type')?.includes('multipart/form-data')) throw new Error('Вложения браузерного чата пока блокируются AnonAI.');
    const source = await request.clone().text();
    const masked = await maskBrowserPayload(source, target(request.url), mask);
    const response = await originalFetch(new Request(request, { body: masked }));
    if (!response.ok) return response;
    const body = await response.text();
    if (!/\[[A-Z_]+_\d+\]/.test(body)) return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
    const restored = await restore(body);
    return new Response(restored, { status: response.status, statusText: response.statusText, headers: response.headers });
  };
}


globalThis.AnonWeb = { browserTarget, maskBrowserPayload, installBrowserFetch };
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.AnonWeb;
