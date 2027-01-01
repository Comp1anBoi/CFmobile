import { app, settings, current, saveProblems, noteSolved, uid } from './state.js';
import { esc, $, actions, openSheet, toast } from './ui.js';
import { native } from './native.js';
import { submissions } from './cfapi.js';
import { verdictText, explainFailure } from './logic.js';
import { script } from './cfapi.js';

let items = [], error = '', loading = false, timer = null;
const isPending = (s) => !s.verdict || s.verdict === 'TESTING';
const color = (s) => (s.verdict === 'OK' ? 'var(--ok)' : isPending(s) ? 'var(--accent)' : /TIME|MEMORY/.test(s.verdict) ? 'var(--warn)' : 'var(--err)');
const ago = (ts) => { const d = Math.max(0, Date.now() / 1000 - ts); if (d < 60) return Math.round(d) + ' sec'; if (d < 3600) return Math.round(d / 60) + ' min'; if (d < 86400) return Math.round(d / 3600) + ' hr'; return Math.round(d / 86400) + ' days'; };
const verdictLine = (s) => {
  let t = verdictText(s.verdict);
  if (['WRONG_ANSWER', 'RUNTIME_ERROR', 'TIME_LIMIT_EXCEEDED', 'MEMORY_LIMIT_EXCEEDED'].includes(s.verdict)) t += ` on test ${s.passedTestCount + 1}`;
  else if (isPending(s) && s.passedTestCount > 0) t += ` · test ${s.passedTestCount + 1}`;
  return t;
};

export function renderSubs() {
  const rows = items.map((s) => `<button class="row" style="width:100%;text-align:left;align-items:flex-start" data-act="subDetail" data-id="${s.id}">
    <span style="width:10px;height:10px;border-radius:50%;background:${color(s)};margin-top:6px;flex:none"></span>
    <span class="grow"><b class="ellip" style="display:block">${esc(`${s.problem.contestId ?? ''}${s.problem.index} · ${s.problem.name}`)}</b>
    <span style="color:${color(s)};font-weight:600">${esc(verdictLine(s))}</span>
    <span class="dim xs" style="display:block">${isPending(s) ? '' : `${s.timeConsumedMillis} ms · ${Math.round(s.memoryConsumedBytes / 1024)} KB · `}${ago(s.creationTimeSeconds)} ago</span></span></button>`).join('');
  $('#p-subs').innerHTML = `<div class="top"><h1>Submissions</h1></div><div class="scroll">
    ${settings.handle ? '' : '<div class="empty">Set your Codeforces handle in Profile ▸ ⚙︎ to see your submissions.</div>'}
    ${error ? `<div class="err">${esc(error)}</div>` : ''}${loading && !items.length ? '<div class="empty">Loading…</div>' : ''}
    ${items.length ? `<div class="card">${rows}</div>` : ''}</div>`;
}

export async function loadSubs() {
  if (!settings.handle) { renderSubs(); return; }
  loading = true; if (app.tab === 'subs') renderSubs();
  try {
    const fresh = await submissions(settings.handle, 40);
    items = fresh; error = '';
    if (noteSolved(fresh.filter((s) => s.verdict === 'OK').map((s) => `${s.problem.contestId || 0}${s.problem.index}`))) document.dispatchEvent(new CustomEvent('cf:settings', { detail: 'solved' }));
  } catch (e) { error = e.message; }
  loading = false;
  if (app.tab === 'subs') renderSubs();
}
export function startSubsPolling() {
  stopSubsPolling();
  const tick = async () => {
    await loadSubs();
    timer = setTimeout(tick, items.some(isPending) ? 3000 : 30000);   // Codeforces allows ~1 request / 2 s
  };
  tick();
}
export function stopSubsPolling() { clearTimeout(timer); timer = null; }

actions.subDetail = async (el) => {
  const s = items.find((x) => String(x.id) === el.dataset.id);
  if (!s) return;
  const failed = s.verdict && s.verdict !== 'OK' && s.verdict !== 'TESTING';
  const cid = s.contestId || s.problem.contestId;
  const pageUrl = cid ? `https://codeforces.com/contest/${cid}/submission/${s.id}` : null;
  const head = `<div style="padding:8px 2px"><div class="b" style="font-size:18px">${esc(`${s.problem.contestId ?? ''}${s.problem.index} · ${s.problem.name}`)}</div>
    <div style="color:${color(s)};font-weight:700;margin-top:4px">${esc(verdictText(s.verdict))}</div>
    <div class="dim sm">${esc(s.programmingLanguage)} · ${s.timeConsumedMillis} ms · ${Math.round(s.memoryConsumedBytes / 1024)} KB</div></div>`;
  const sheet = openSheet({ title: 'Submission', body: head + (failed ? '<div class="dim" style="padding:12px 2px">Loading test details…</div>' : s.verdict === 'OK' ? '<div class="ok b" style="padding:12px 2px">✓ All tests passed.</div>' : '<div class="dim" style="padding:12px 2px">Still being judged…</div>') });
  if (!failed) return;
  const fallback = (note) => sheet.set(head + `<div style="background:rgba(248,81,73,.12);border-radius:10px;padding:12px;margin:10px 0"><b>${esc(explainFailure({ verdict: s.verdict, passed: s.passedTestCount }).headline)}</b></div>
    <p class="dim sm">${esc(note)}</p>${pageUrl ? '<button class="btn ghost block" data-act="openSub">Open this submission in my browser</button>' : ''}`);
  sheet.body.addEventListener('click', (e) => { if (e.target.closest('[data-act="openSub"]') && pageUrl) native.open(pageUrl, settings.browser); });
  if (!pageUrl) { fallback('Test details are not available for this submission.'); return; }
  try {
    const body = await script('submissionDetail');
    const d = JSON.parse(await native.webRun(pageUrl, body, { sid: s.id }, false));
    if (!d.ok || !(d.testCount > 0)) { fallback("Codeforces didn't share the test details for this one."); return; }
    const ex = explainFailure({ verdict: s.verdict, passed: s.passedTestCount, detail: d });
    const blk = (t, v) => (v ? `<div class="lbl">${t}</div><div class="block mono">${esc(String(v).slice(0, 2000))}</div>` : '');
    sheet.set(head + `<div style="background:rgba(248,81,73,.12);border-radius:10px;padding:12px;margin:10px 0"><b>${esc(ex.headline)}</b>${ex.detail ? `<div class="dim sm" style="margin-top:4px">${esc(ex.detail)}</div>` : ''}</div>
      ${blk('Test input', d.input)}${blk('Expected (jury)', d.answer)}${blk('Your output', d.output)}
      ${d.input && app.problems.some((p) => p.id === `${s.problem.contestId}${s.problem.index}`) ? '<button class="btn ghost block" style="margin-top:12px" data-act="addFailing">Add this test to my Tests tab</button>' : ''}
      ${pageUrl ? '<button class="btn ghost block" style="margin-top:8px" data-act="openSub">Open in my browser</button>' : ''}`);
    sheet.body.addEventListener('click', (e) => {
      if (!e.target.closest('[data-act="addFailing"]')) return;
      const p = app.problems.find((q) => q.id === `${s.problem.contestId}${s.problem.index}`);
      if (!p) return;
      const nl = (t) => (t.endsWith('\n') ? t : t + '\n');
      p.tests.push({ id: uid(), input: nl(d.input), expected: d.answer ? nl(d.answer) : '', isSample: false, label: 'Failed on Codeforces' });
      saveProblems(); toast('Added to Tests'); document.dispatchEvent(new Event('cf:refresh'));
    });
  } catch { fallback('Test details need the in-app Codeforces login (Profile ▸ ⚙︎ ▸ Log in).'); }
};
