export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const actions = {};            // data-act name -> (element, event) => void
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = actions[el.dataset.act];
  if (f) { e.preventDefault(); f(el, e); }
});

// ---- bottom sheets ----
const stack = [];
export function openSheet({ title, body = '', right = '', small = false, onClose } = {}) {
  const bd = document.createElement('div');
  bd.className = 'bd';
  bd.innerHTML = `<div class="sheet ${small ? 'small' : ''}"><div class="sheet-head"><button class="btn ghost" data-sheet-close>Close</button><span class="t">${esc(title)}</span><span data-sheet-right>${right}</span></div><div class="sheet-body"></div></div>`;
  document.getElementById('sheets').append(bd);
  const ctl = {
    el: bd, body: bd.querySelector('.sheet-body'), head: bd.querySelector('[data-sheet-right]'),
    set(html) { ctl.body.innerHTML = html; },
    close() { const i = stack.indexOf(ctl); if (i >= 0) stack.splice(i, 1); bd.remove(); onClose && onClose(); },
  };
  ctl.body.innerHTML = body;
  bd.querySelector('[data-sheet-close]').onclick = () => ctl.close();
  bd.addEventListener('click', (e) => { if (e.target === bd) ctl.close(); });
  stack.push(ctl);
  return ctl;
}
export const closeTopSheet = () => { const s = stack[stack.length - 1]; if (s) { s.close(); return true; } return false; };
export const sheetOpen = () => stack.length > 0;

/** Small confirm dialog. buttons: [{label, primary?, danger?, run}] */
export function ask(title, message, buttons) {
  const html = `<p class="dim" style="margin:12px 2px">${esc(message)}</p>` + buttons.map((b, i) => `<button class="btn block ${b.primary ? '' : (b.danger ? 'danger' : 'ghost')}" style="margin:8px 0" data-ask="${i}">${esc(b.label)}</button>`).join('');
  const s = openSheet({ title, body: html, small: true });
  s.body.querySelectorAll('[data-ask]').forEach((el) => { el.onclick = () => { const b = buttons[+el.dataset.ask]; s.close(); b.run && b.run(); }; });
  return s;
}

let toastTimer;
export function toast(msg, ms = 2600) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export const ICONS = {
  code: '<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
  tests: '<svg viewBox="0 0 24 24"><circle cx="5" cy="7" r="2.3"/><circle cx="5" cy="17" r="2.3"/><path d="M11 7h10M11 17h10M4 7l1 1 2-2"/></svg>',
  subs: '<svg viewBox="0 0 24 24"><path d="M21 3L3 10.5l7 2.5 2.5 7z"/><path d="M10 13L21 3"/></svg>',
  cont: '<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8M10 18h4"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M9 6h12M9 12h12M9 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  hammer: '<svg viewBox="0 0 24 24"><path d="M14 4l6 6-3 3-6-6zM12 9L3 18l3 3 9-9"/></svg>',
  play: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M7 4l13 8-13 8z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  aa: '<svg viewBox="0 0 24 24"><path d="M3 18l5-13 5 13M5 13h6M14 18l3.5-9 3.5 9M15.5 15h4"/></svg>',
};
