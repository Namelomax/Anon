import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { browserTarget, maskBrowserPayload, installBrowserFetch } = createRequire(import.meta.url)('../web-protocol.cjs');
const NAME = 'Иван Петров';
const TOKEN = '[PERSON_1]';

async function mask(text) { return text.replaceAll(NAME, TOKEN); }
async function restore(text) { return text.replaceAll(TOKEN, NAME); }

test('targets only conversation endpoints on supported hosts', () => {
  assert.equal(browserTarget('https://chatgpt.com/backend-api/f/conversation'), 'chatgpt');
  assert.equal(browserTarget('https://www.kimi.com/api/chat/123/completion/stream'), 'kimi');
  assert.equal(browserTarget('https://example.org/backend-api/conversation'), null);
  assert.equal(browserTarget('https://chatgpt.com/backend-api/conversations'), null);
});

test('ChatGPT text parts are masked and attachments fail closed', async () => {
  const payload = { model: 'synthetic', messages: [{ id: 'm1', content: { content_type: 'text', parts: [`Имя: ${NAME}`] } }] };
  const masked = JSON.parse(await maskBrowserPayload(JSON.stringify(payload), 'chatgpt', mask));
  assert.equal(masked.messages[0].content.parts[0], `Имя: ${TOKEN}`);
  assert.equal(masked.messages[0].id, 'm1');
  await assert.rejects(() => maskBrowserPayload(JSON.stringify({ messages: [{ content: { parts: [{ asset_pointer: 'synthetic' }] } }] }), 'chatgpt', mask), /Вложения/);
});

test('Kimi known text fields are masked and unknown payloads fail closed', async () => {
  const masked = JSON.parse(await maskBrowserPayload(JSON.stringify({ content: NAME, model: 'synthetic' }), 'kimi', mask));
  assert.deepEqual(masked, { content: TOKEN, model: 'synthetic' });
  await assert.rejects(() => maskBrowserPayload(JSON.stringify({ unknown: NAME }), 'kimi', mask), /заблокирована/);
});

test('fetch interceptor masks upstream body and restores buffered SSE response', async () => {
  let upstream;
  const originalFetch = async request => {
    upstream = await request.text();
    return new Response(`data: {"text":"${TOKEN}"}\n\n`, { headers: { 'Content-Type': 'text/event-stream' } });
  };
  const protectedFetch = installBrowserFetch({ originalFetch, mask, restore });
  const response = await protectedFetch('https://chatgpt.com/backend-api/conversation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ content: { parts: [NAME] } }] })
  });
  assert.equal(JSON.parse(upstream).messages[0].content.parts[0], TOKEN);
  assert.equal(await response.text(), `data: {"text":"${NAME}"}\n\n`);
});

test('non-chat requests bypass interceptor unchanged', async () => {
  let called = false;
  const protectedFetch = installBrowserFetch({ originalFetch: async () => { called = true; return new Response('ok'); }, mask, restore });
  await protectedFetch('https://chatgpt.com/api/auth/session');
  assert.equal(called, true);
});
