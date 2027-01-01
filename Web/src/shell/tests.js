import { app, settings, current, saveProblems, uid, saveCode } from './state.js';
import { esc, $, actions, openSheet, toast, ICONS, ask } from './ui.js';
import { native } from './native.js';
import { runAll, runSingle, allPassed, editor, resplit, unsplit } from './code.js';

const BADGE = {
  AC: '<span class="ok b">✓</span>', WA: '<span class="bad b">✕</span>', TLE: '<span class="warn b">⏱</span>', RE: '<span class="bad b">!</span>',
  RAN: '<span class="blue b">▶</span>', running: '<span class="dim">…</span>',
};

export function renderTests() {
  const el = $('#p-tests');
  const p = current();
  const diag = app.diagnostics.length
    ? `<div class="sect">${app.diagnostics.some((d) => d.severity === 'error') ? 'Fix this first' : 'Heads up'}</div><div class="card">${app.diagnostics.slice(0, 3).map((d) => `<div class="row"><b class="${d.severity === 'error' ? 'bad' : 'warn'}">Line ${d.line}</b><span class="grow">${esc(d.message)}</span></div>`).join('')}</div>` : '';
  const cards = p.tests.map((t, i) => {
    const r = app.results[t.id];
    const label = t.label || (t.isSample ? 'Sample ' + (t.group || i + 1) : 'Custom ' + (i + 1));
    const open = app.open.has(t.id) || (r && r.verdict === 'WA');
    const blocks = open ? `<div style="padding:0 14px 12px"><div class="lbl">Input</div><div class="block mono">${esc(t.input)}</div>${t.expected ? `<div class="lbl">Expected</div><div class="block mono">${esc(t.expected)}</div>` : ''}${r && r.verdict !== 'running' ? `<div class="lbl">Your output</div><div class="block mono">${esc(r.output || '(empty)')}</div>` : ''}</div>` : '';
    const msg = r && r.message ? `<div class="sm ${r.verdict === 'AC' ? 'dim' : 'bad'}" style="padding:0 14px 8px">${esc(r.message)}</div>` : '';
    return `<div class="card" style="margin:8px 0"><div class="row" data-act="toggleTest" data-id="${t.id}">
      <span style="width:22px;text-align:center">${r ? BADGE[r.verdict] || '' : '<span class="dim">○</span>'}</span>
      <b class="grow ellip">${esc(label)}</b>${r && r.ms ? `<span class="dim xs">${r.ms} ms</span>` : ''}
      ${t.isSample && t.group ? `<button class="ibtn" data-act="splitMenu" data-group="${t.group}" aria-label="Split options">⋯</button>` : (t.isSample ? '' : `<button class="ibtn bad" data-act="delTest" data-id="${t.id}" aria-label="Delete">✕</button>`)}
      <button class="ibtn" data-act="runOne" data-id="${t.id}" aria-label="Run">${ICONS.play}</button></div>${msg}${blocks}</div>`;
  }).join('');
  el.innerHTML = `<div class="top"><button class="ibtn" data-act="addTest" aria-label="Add test">${ICONS.plus}</button><b class="grow ellip" style="text-align:center">${esc(p.title)}</b>
    <span style="display:flex;align-items:center;gap:4px">${app.runningAll || app.compiling ? '<span class="ibtn dim">…</span>' : `<button class="ibtn" data-act="runall" aria-label="Run all">${ICONS.play}</button>`}<button class="btn" data-act="submit" ${p.contestId ? '' : 'disabled style="opacity:.4"'}>Submit</button></span></div>
    <div class="scroll">${app.lastCompileMs ? `<div class="xs dim" style="text-align:right;padding-top:8px">compiled in ${app.lastCompileMs} ms</div>` : ''}${diag}
    ${p.tests.length ? cards : '<div class="empty">No tests yet.<br>Import a problem from the Code tab, or add your own with +.</div>'}</div>`;
}

actions.toggleTest = (el, e) => { if (e.target.closest('button')) return; const id = el.dataset.id; if (app.open.has(id)) app.open.delete(id); else app.open.add(id); renderTests(); };
actions.runOne = (el) => { const t = current().tests.find((x) => x.id === el.dataset.id); if (t) runSingle(t); };
actions.delTest = (el) => { const p = current(); p.tests = p.tests.filter((t) => t.id !== el.dataset.id); delete app.results[el.dataset.id]; saveProblems(); renderTests(); };

actions.addTest = () => {
  const s = openSheet({ title: 'New test', body: `<div class="field"><label>Input</label><textarea id="nt-in" rows="6" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea></div>
    <div class="field"><label>Expected output (optional)</label><textarea id="nt-out" rows="4" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea></div>
    <button class="btn block" data-act="saveTest">Add test</button>` });
  actions.saveTest = () => {
    const input = $('#nt-in').value, expected = $('#nt-out').value;
    if (!input.trim()) return;
    current().tests.push({ id: uid(), input: input.endsWith('\n') ? input : input + '\n', expected, isSample: false });
    saveProblems(); s.close(); renderTests();
  };
};

actions.splitMenu = (el) => {
  const g = +el.dataset.group;
  const s = openSheet({ title: 'Split sample', small: true, body: `<button class="btn ghost block" style="margin:8px 0" data-sp="auto">Auto-split into cases</button>
    <div class="field"><label>Or: lines per case (e.g. 2, or 2,3,2)</label><input id="sp-sizes" inputmode="numeric" placeholder="2"></div>
    <button class="btn ghost block" style="margin:8px 0" data-sp="manual">Split by these lines</button>
    <button class="btn danger block" style="margin:8px 0" data-sp="merge">Merge back into one</button><div class="err" id="sp-err"></div>` });
  s.body.addEventListener('click', (e) => {
    const k = e.target.closest('[data-sp]')?.dataset.sp;
    if (!k) return;
    if (k === 'merge') { unsplit(g); s.close(); return; }
    let sizes = null;
    if (k === 'manual') { sizes = ($('#sp-sizes').value || '').split(/[ ,]+/).map(Number).filter((n) => n > 0); if (!sizes.length) { $('#sp-err').textContent = 'Enter the number of lines per case.'; return; } }
    if (resplit(g, sizes)) s.close(); else $('#sp-err').textContent = "Couldn't split it that way (the lines don't add up).";
  });
};

actions.submit = () => {
  const p = current();
  if (!p.contestId) return;
  ask(allPassed() ? `Submit ${p.id}?` : `Not all tests pass yet. Submit ${p.id} anyway?`,
    'Your code is copied to the clipboard and Codeforces opens in your browser, where your saved password works. Paste the code there and press Submit.',
    [{ label: 'Copy code & open Codeforces', primary: true, run: async () => {
      const code = (await editor()).getCode();
      native.copy(code);
      app.pendingSubmit = true;
      native.open(`https://codeforces.com/contest/${p.contestId}/submit/${p.index}`, settings.browser);
    } }, { label: 'Cancel' }]);
};
