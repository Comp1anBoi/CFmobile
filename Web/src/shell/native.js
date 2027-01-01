// Promise wrappers over the Kotlin bridge (window.AndroidBridge). In a plain browser / tests, window.__bridge is used instead.
const pending = new Map();
let seq = 0;
window.shellNative = window.shellNative || {};
Object.assign(window.shellNative, {
  onResult(id, ok, payload) {
    const p = pending.get(id);
    if (!p) return;
    pending.delete(id);
    if (ok) p.resolve(payload); else p.reject(new Error(payload));
  },
});
const B = () => window.AndroidBridge || window.__bridge || null;
const call = (fn) => new Promise((resolve, reject) => {
  const b = B();
  if (!b) { reject(new Error('This feature needs the Android app.')); return; }
  const id = 'c' + (++seq);
  pending.set(id, { resolve, reject });
  try { fn(b, id); } catch (e) { pending.delete(id); reject(e); }
});
export const native = {
  isApp: () => !!window.AndroidBridge,
  http: (url) => call((b, id) => b.http(id, url)),
  /** Loads `url` in a browser window (visible: the user sees it), runs `body` after each page load until it returns {ok:true}. */
  webRun: (url, body, args = {}, visible = true) => call((b, id) => b.webRun(id, url, body, JSON.stringify(args), !!visible)),
  open: (url, browser) => { const b = B(); if (b) b.open(url, browser || 'system'); else window.open(url, '_blank'); },
  copy: (text) => { const b = B(); if (b) b.copy(text); else navigator.clipboard?.writeText(text).catch(() => {}); },
  haptic: () => { const b = B(); if (b) b.haptic(); },
  schedule: (list) => { const b = B(); if (b) b.schedule(JSON.stringify(list)); },
  share: (text) => { const b = B(); if (b) b.share(text); },
};
