(() => {
  if (window.fetch.__anonaiProtected) return;
  let sequence = 0;
  const pending = new Map();
  document.addEventListener('anonai-web-response', event => {
    const detail = event.detail;
    const waiter = pending.get(detail?.id);
    if (!waiter) return;
    pending.delete(detail.id);
    if (detail.error) waiter.reject(new Error(detail.error));
    else waiter.resolve(detail.text);
  });
  function call(action, text) {
    const id = `web-${Date.now()}-${++sequence}`;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      document.dispatchEvent(new CustomEvent('anonai-web-request', { detail: { id, action, text } }));
    });
  }
  const wrapped = AnonWeb.installBrowserFetch({
    originalFetch: window.fetch.bind(window),
    mask: text => call('WEB_MASK', text),
    restore: text => call('WEB_RESTORE', text)
  });
  Object.defineProperty(wrapped, '__anonaiProtected', { value: true });
  window.fetch = wrapped;
})();
