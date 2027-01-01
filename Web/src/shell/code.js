import { app, settings, current, saveProblems, loadCode, saveCode, getTemplate, uid } from './state.js';
import { esc, $, actions, openSheet, toast, ICONS, ask } from './ui.js';
import { native } from './native.js';
import { parseProblemURL, splitSample } from './logic.js';
import { script, problemURL } from './cfapi.js';
import { applyTheme } from '../themes.js';

const refresh = () => document.dispatchEvent(new Event('cf:refresh'));

// ---- the three embedded pages: editor, problem reader, compiler ----
const win = (id) => document.getElementById(id).contentWindow;
const waitFor = (get) => new Promise((res) => { const t = () => { let v; try { v = get(); } catch { v = null; } if (v) res(v); else setTimeout(t, 60); }; t(); });
export const editor = () => waitFor(() => win('f-editor').cf);
export const reader = () => waitFor(() => win('f-reader').cfReader);
export const engine = () => waitFor(() => win('f-engine').cfEngine);

export async function applyAppearance() {
  applyTheme(settings.theme);
  const ed = await editor();
  ed.setTheme(settings.theme); ed.setFontSize(settings.fontSize);
  ed.setOptions({ indent: settings.indent, autoClose: settings.autoClose, chips: settings.chips, haptics: settings.haptics });
  const rd = await reader();
  rd.setTheme(settings.theme); rd.setFontSize(settings.readerFontSize);
  rd.setPrefs({ highlight: settings.readerHighlight, sentences: settings.readerSentences, serif: settings.readerSerif });
  renderReader();
}

export async function renderReader() {
  const p = current();
  const rd = await reader();
  if (!p.statementHTML) { rd.render(null); return; }
  const solved = settings.revealWhenSolved && app.solvedIDs.has(p.id);
  const secs = p.timeLimitMs / 1000;
  rd.render({
    title: p.title, html: p.statementHTML,
    samples: p.tests.filter((t) => t.isSample && (t.isCombined || !t.label)).map((t) => ({ input: t.input, output: t.expected })),
    timeLimit: `${secs} second${secs === 1 ? '' : 's'}`, memoryLimit: p.memoryLimit, input: p.ioMode, output: p.ioMode ? p.ioMode.replace('input', 'output') : undefined,
    tags: p.tags, rating: p.rating, hideTags: settings.hideTags && !solved, hideRating: settings.hideRating && !solved,
  });
}

// ---- header of the Code tab ----
export function setSeg(n) {
  app.seg = n;
  document.getElementById('f-reader').classList.toggle('off', n !== 0);
  document.getElementById('f-editor').classList.toggle('off', n !== 1);
  renderCodeTop();
}
export function renderCodeTop() {
  const right = app.seg === 0
    ? `<button class="ibtn" data-act="readmenu" title="Reading options">${ICONS.aa}</button>`
    : `${app.compiling ? '<span class="ibtn dim">…</span>' : `<button class="ibtn" data-act="compile" title="Check for errors">${ICONS.hammer}</button>`}<button class="ibtn" data-act="runall" title="Run all tests">${ICONS.play}</button>`;
  $('#code-top').innerHTML = `<button class="ibtn" data-act="problems" title="Problems">${ICONS.list}</button>
    <div class="seg"><button data-act="seg" data-n="0" class="${app.seg === 0 ? 'on' : ''}">Problem</button><button data-act="seg" data-n="1" class="${app.seg === 1 ? 'on' : ''}">Code</button></div>
    <div style="display:flex;min-width:80px;justify-content:flex-end">${right}</div>`;
}

// ---- problems ----
export async function openProblem(id) {
  if (!app.problems.some((p) => p.id === id)) return;
  let code = loadCode(id);
  if (code == null) { code = getTemplate(); saveCode(id, code); }
  const ed = await editor();
  // setCode + currentId change happen together so a late "code" message can't overwrite the new problem
  ed.setCode(code); ed.clearDiagnostics();
  app.currentId = id; app.results = {}; app.diagnostics = []; app.compiledCode = null; app.open = new Set();
  saveProblems();
  renderReader(); renderCodeTop(); refresh();
}

export function onEditorCode(code) { if (code !== loadCode(app.currentId)) saveCode(app.currentId, code); }

function sampleTests(n, input, expected, sizes, split) {
  const parts = split ? splitSample(input, expected, sizes) : null;
  if (parts) {
    return [
      ...parts.map((p, k) => ({ id: uid(), input: p.input, expected: p.expected, isSample: true, label: `Sample ${n} · case ${k + 1}`, group: n })),
      { id: uid(), input, expected, isSample: true, label: `Sample ${n} · all cases together`, isCombined: true, group: n },
    ];
  }
  return [{ id: uid(), input, expected, isSample: true, group: n }];
}

function addImported(ip, contestId, index, url) {
  const id = `${contestId}${index}`;
  const tests = [];
  const ins = ip.inputs || [], outs = ip.outputs || [];
  for (let i = 0; i < Math.min(ins.length, outs.length); i++) tests.push(...sampleTests(i + 1, ins[i], outs[i], null, settings.autoSplit));
  const title = `${contestId}${index} · ${ip.title || 'Problem'}`;
  const at = app.problems.findIndex((p) => p.id === id);
  const base = { title, url, timeLimitMs: ip.timeLimitMs || 2000, statementHTML: ip.statement, memoryLimit: ip.memoryLimit, ioMode: ip.input, updated: Date.now() };
  if (at >= 0) {
    const custom = app.problems[at].tests.filter((t) => !t.isSample);
    app.problems[at] = { ...app.problems[at], ...base, tests: [...tests, ...custom] };
  } else {
    app.problems.splice(1, 0, { id, contestId, index, tests, ...base });
  }
  saveProblems();
  return id;
}

export async function importProblem(contestId, index) {
  const url = problemURL(contestId, index);
  toast('Opening the problem page… complete any check shown.', 4500);
  try {
    const body = await script('extractProblem');
    const ip = JSON.parse(await native.webRun(url, body, {}, true));
    if (!ip.ok) throw new Error(ip.reason || 'problem not found');
    const id = addImported(ip, contestId, index, url);
    await openProblem(id);
    setSeg(0);
    document.dispatchEvent(new CustomEvent('cf:tab', { detail: 'code' }));
    return true;
  } catch (e) {
    if (String(e.message) !== 'closed') toast('Import failed: ' + e.message, 5000);
    return false;
  }
}

// ---- splitting multi-case samples (tests tab menu) ----
export function resplit(group, sizes) {
  const p = current();
  const orig = p.tests.find((t) => t.isSample && t.group === group && (t.isCombined || !t.label));
  if (!orig || !splitSample(orig.input, orig.expected, sizes)) return false;
  const fresh = sampleTests(group, orig.input, orig.expected, sizes, true);
  const at = p.tests.findIndex((t) => t.isSample && t.group === group);
  p.tests = p.tests.filter((t) => !(t.isSample && t.group === group));
  p.tests.splice(at, 0, ...fresh);
  app.results = {}; saveProblems(); refresh();
  return true;
}
export function unsplit(group) {
  const p = current();
  const orig = p.tests.find((t) => t.isSample && t.group === group && t.isCombined);
  if (!orig) return;
  const at = p.tests.findIndex((t) => t.isSample && t.group === group);
  p.tests = p.tests.filter((t) => !(t.isSample && t.group === group));
  p.tests.splice(at, 0, { id: uid(), input: orig.input, expected: orig.expected, isSample: true, group });
  app.results = {}; saveProblems(); refresh();
}

// ---- compile + run ----
export async function compile() {
  const ed = await editor();
  const code = ed.getCode();
  if (app.compiledCode === code) return true;
  app.compiling = true; renderCodeTop(); refresh();
  try {
    const en = await engine();
    const r = await en.compile(code, { std: settings.std, checks: settings.checks });
    app.lastCompileMs = r.ms;
    let diags = r.diagnostics.map((d) => ({ line: d.line, col: d.col, severity: d.severity, message: d.message }));
    if (!r.ok && !diags.length) diags = [{ line: 1, severity: 'error', message: 'Compilation failed. ' + String(r.raw || '').slice(0, 160) }];
    app.diagnostics = diags;
    app.compiledCode = r.ok ? code : null;
    if (diags.length) ed.setDiagnostics(diags); else ed.clearDiagnostics();
    return r.ok;
  } catch (e) {
    toast('Compiler problem: ' + e.message, 5000);
    return false;
  } finally { app.compiling = false; renderCodeTop(); refresh(); }
}

async function runTest(t) {
  app.results[t.id] = { verdict: 'running', output: '', ms: 0, message: '' }; refresh();
  try {
    const en = await engine();
    const r = await en.runOne(t.input, t.expected ? t.expected : null, { timeLimitMs: Math.max(current().timeLimitMs * 2, 4000) });
    const res = { verdict: r.verdict, output: r.stdout || '', ms: r.ms || 0, message: r.fault ? r.fault.message : '' };
    if (r.verdict === 'TLE') res.message = 'Time limit exceeded (phone limit)';
    app.results[t.id] = res;
    if (r.fault && r.fault.kind === 'ub' && r.fault.line) {
      const d = [{ line: r.fault.line, severity: 'error', message: r.fault.message }];
      app.diagnostics = d; (await editor()).setDiagnostics(d);
    }
  } catch (e) { app.results[t.id] = { verdict: 'RE', output: '', ms: 0, message: e.message }; }
  refresh();
}
export async function runAll() {
  app.runningAll = true; app.results = {}; refresh();
  try { if (await compile()) for (const t of current().tests) await runTest(t); }
  finally { app.runningAll = false; refresh(); }
}
export async function runSingle(t) { if (await compile()) await runTest(t); }
export const allPassed = () => { const ts = current().tests; return ts.length > 0 && ts.every((t) => app.results[t.id]?.verdict === 'AC'); };

// ---- actions in the Code tab ----
actions.seg = (el) => setSeg(+el.dataset.n);
actions.compile = () => { compile(); };
actions.runall = () => { document.dispatchEvent(new CustomEvent('cf:tab', { detail: 'tests' })); runAll(); };

function problemsBody() {
  const items = app.problems.map((p) => `<div class="row"><button class="grow ellip b" style="text-align:left" data-act="pickProblem" data-id="${esc(p.id)}">${esc(p.title)}${p.id === app.currentId ? ' <span class="blue">✓</span>' : ''}</button>${p.id === 'scratch' ? '' : `<button class="ibtn bad" data-act="delProblem" data-id="${esc(p.id)}" aria-label="Delete">✕</button>`}</div>`).join('');
  return `<div class="sect">Import from Codeforces</div>
    <div class="field"><input id="imp-url" type="url" placeholder="Paste a problem link" autocapitalize="none" autocomplete="off" spellcheck="false"></div>
    <button class="btn block" data-act="doImport">Import problem</button><div class="err" id="imp-err"></div>
    <div class="sect">Problems</div><div class="card">${items}</div>`;
}
let problemsSheet = null;
actions.problems = () => { problemsSheet = openSheet({ title: 'Problems', body: problemsBody(), onClose: () => { problemsSheet = null; } }); };
actions.pickProblem = async (el) => { await openProblem(el.dataset.id); problemsSheet?.close(); };
actions.delProblem = (el) => {
  const id = el.dataset.id;
  app.problems = app.problems.filter((p) => p.id !== id);
  try { localStorage.removeItem('code:' + id); } catch { /* ignore */ }
  if (app.currentId === id) openProblem('scratch'); else saveProblems();
  problemsSheet?.set(problemsBody());
};
actions.doImport = async () => {
  const parsed = parseProblemURL(($('#imp-url')?.value || '').trim());
  if (!parsed) { const e = $('#imp-err'); if (e) e.textContent = "That doesn't look like a Codeforces problem link."; return; }
  const ok = await importProblem(parsed.contestId, parsed.index);
  if (ok) problemsSheet?.close();
};
actions.readmenu = () => {
  const tog = (k, label) => `<label class="tog"><span>${label}</span><input type="checkbox" data-read="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  const s = openSheet({ title: 'Reading', small: true, body: `${tog('readerHighlight', 'Bold key words')}${tog('readerSentences', 'One sentence per line')}${tog('readerSerif', 'Serif font')}
    <div class="row"><span class="grow">Text size: <b id="rs">${settings.readerFontSize}</b></span><button class="btn ghost" data-act="rsize" data-d="-1">A−</button><button class="btn ghost" data-act="rsize" data-d="1">A+</button></div>
    ${current().url ? '<button class="btn ghost block" style="margin-top:8px" data-act="openProblemWeb">Open on Codeforces</button>' : ''}` });
  s.body.addEventListener('change', (e) => { const k = e.target.dataset.read; if (!k) return; settings[k] = e.target.checked; document.dispatchEvent(new CustomEvent('cf:settings', { detail: k })); });
};
actions.rsize = (el) => { settings.readerFontSize = Math.max(13, Math.min(26, settings.readerFontSize + +el.dataset.d)); const n = $('#rs'); if (n) n.textContent = settings.readerFontSize; document.dispatchEvent(new CustomEvent('cf:settings', { detail: 'readerFontSize' })); };
actions.openProblemWeb = () => { const u = current().url; if (u) native.open(u, settings.browser); };
