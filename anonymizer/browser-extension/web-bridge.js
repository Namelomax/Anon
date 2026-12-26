document.addEventListener('anonai-web-request', event => {
  const detail = event.detail;
  if (!detail || typeof detail.id !== 'string' || !['WEB_MASK', 'WEB_RESTORE'].includes(detail.action) || typeof detail.text !== 'string') return;
  chrome.runtime.sendMessage({ type: detail.action, text: detail.text }).then(result => {
    document.dispatchEvent(new CustomEvent('anonai-web-response', {
      detail: result?.ok ? { id: detail.id, text: result.text } : { id: detail.id, error: result?.error || 'AnonAI не настроен или запрос отклонён.' }
    }));
  }).catch(() => {
    document.dispatchEvent(new CustomEvent('anonai-web-response', { detail: { id: detail.id, error: 'Нет связи с расширением AnonAI.' } }));
  });
});
