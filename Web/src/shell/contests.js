import { app, settings, saveSettings } from './state.js';
import { esc, $, actions, openSheet, toast, ask } from './ui.js';
import { native } from './native.js';
import { contests, contestProblems, submissions, problemURL } from './cfapi.js';
import { importProblem } from './code.js';

let list = [], error = '', loading = false, loadedAt = 0;
const fmt = (ts) => new Date(ts * 1000).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const dur = (s) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
const until = (ts) => {
  let s = Math.max(0, Math.round(ts - Date.now() / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
};
const isReg = (id) => settings.registered.includes(id);

export function renderContests() {
  const live = list.filter((c) => c.phase === 'CODING');
  const up = list.filter((c) => c.phase === 'BEFORE').sort((a, b) => (a.startTimeSeconds || 1e12) - (b.startTimeSeconds || 1e12));
  const past = list.filter((c) => c.phase === 'FINISHED').sort((a, b) => (b.startTimeSeconds || 0) - (a.startTimeSeconds || 0)).slice(0, 25);
  const liveHTML = live.length ? `<div class="sect">Live now</div><div class="card">${live.map((c) => `<button class="row" style="width:100%;text-align:left" data-act="liveContest" data-id="${c.id}"><span class="grow"><span class="bad b xs">● LIVE</span><br><b>${esc(c.name)}</b><br><span class="dim xs">Ends in ${until(c.startTimeSeconds + c.durationSeconds)}</span></span></button>`).join('')}</div>` : '';
  const upHTML = `<div class="sect">Upcoming</div><div class="card">${up.map((c) => {
    const muted = settings.muted.includes(c.id);
    return `<div class="row" style="align-items:flex-start"><span class="grow"><b>${esc(c.name)}</b><br><span class="dim sm">${fmt(c.startTimeSeconds)} · ${dur(c.durationSeconds)}</span><br><span class="xs dim">Starts in <b style="color:var(--fg)">${until(c.startTimeSeconds)}</b></span></span>
      <span style="display:flex;align-items:center;gap:6px;flex-direction:column">${isReg(c.id)
        ? `<button class="pill ok" style="background:rgba(48,209,88,.15)" data-act="unreg" data-id="${c.id}">✓ Registered</button>`
        : `<button class="btn" data-act="register" data-id="${c.id}">Register</button>`}
      <button class="ibtn" style="width:auto;height:28px;font-size:13px" data-act="bell" data-id="${c.id}">${muted ? '🔕 muted' : '🔔'}</button></span></div>`;
  }).join('') || '<div class="row dim">No upcoming contests.</div>'}</div>`;
  const pastHTML = past.length ? `<div class="sect">Past contests</div><div class="card">${past.map((c) => `<button class="row" style="width:100%;text-align:left" data-act="pastContest" data-id="${c.id}"><span class="grow"><span class="sm">${esc(c.name)}</span><br><span class="dim xs">${new Date(c.startTimeSeconds * 1000).toLocaleDateString()}</span></span></button>`).join('')}</div>` : '';
  $('#p-contests').innerHTML = `<div class="top"><h1>Contests</h1><button class="ibtn" data-act="reloadContests" aria-label="Refresh">⟳</button></div><div class="scroll">
    ${error ? `<div class="err">${esc(error)}</div>` : ''}${loading && !list.length ? '<div class="empty">Loading…</div>' : ''}${liveHTML}${upHTML}${pastHTML}</div>`;
}

export async function loadContests(force = false) {
  if (!force && list.length && Date.now() - loadedAt < 5 * 60000) { renderContests(); return; }
  loading = true; renderContests();
  try { list = await contests(); loadedAt = Date.now(); error = ''; scheduleReminders(); }
  catch (e) { error = e.message; }
  loading = false; renderContests();
}

export function scheduleReminders() {
  const out = [];
  for (const c of list) {
    if (c.phase !== 'BEFORE' || !c.startTimeSeconds || settings.muted.includes(c.id)) continue;
    const start = c.startTimeSeconds * 1000;
    if (settings.notifyDay && start - 864e5 > Date.now()) out.push({ id: c.id * 10, at: start - 864e5, title: c.name, body: 'Contest starts in 24 hours.' });
    if (settings.notifyQuarter && start - 9e5 > Date.now()) out.push({ id: c.id * 10 + 1, at: start - 9e5, title: c.name, body: 'Contest starts in 15 minutes.' });
  }
  native.schedule(out.slice(0, 40));
}

actions.reloadContests = () => loadContests(true);
actions.bell = (el) => { const id = +el.dataset.id; const i = settings.muted.indexOf(id); if (i >= 0) settings.muted.splice(i, 1); else settings.muted.push(id); saveSettings(); scheduleReminders(); renderContests(); };
actions.register = (el) => {
  const c = list.find((x) => x.id === +el.dataset.id);
  if (!c) return;
  app.pendingReg = c;
  native.open(`https://codeforces.com/contestRegistration/${c.id}`, settings.browser);
};
actions.unreg = (el) => {
  const id = +el.dataset.id;
  ask('Registered', 'You marked this contest as registered.', [{ label: 'Mark as not registered', danger: true, run: () => { settings.registered = settings.registered.filter((x) => x !== id); saveSettings(); renderContests(); } }, { label: 'Keep' }]);
};
/** Called when the app returns from the browser after tapping Register. */
export function confirmPendingRegistration() {
  const c = app.pendingReg;
  if (!c) return;
  app.pendingReg = null;
  ask('Did you register?', `Mark ${c.name} as registered so it shows here.`, [
    { label: 'Yes, I registered', primary: true, run: () => { if (!settings.registered.includes(c.id)) settings.registered.push(c.id); saveSettings(); renderContests(); } },
    { label: 'Not yet' }]);
}

async function problemsSheet(c, live) {
  const s = openSheet({ title: c.name, body: '<div class="dim" style="padding:16px 2px">Loading problems…</div>' });
  try {
    const problems = await contestProblems(c.id);
    let subs = [];
    if (live && settings.handle) { try { subs = (await submissions(settings.handle, 60)).filter((x) => (x.contestId || x.problem.contestId) === c.id); } catch { /* chips are optional */ } }
    const chip = (idx) => {
      const mine = subs.filter((x) => x.problem.index === idx);
      if (mine.some((x) => x.verdict === 'OK')) return '<span class="ok xs b">✓ Solved</span>';
      const last = mine[0];
      return last ? `<span class="${!last.verdict || last.verdict === 'TESTING' ? 'blue' : 'bad'} xs b">${last.verdict ? last.verdict.replace(/_/g, ' ').toLowerCase() : 'running'}</span>` : '';
    };
    s.set(`<div class="card">${problems.map((p) => `<button class="row" style="width:100%;text-align:left" data-act="ctProblem" data-cid="${c.id}" data-idx="${esc(p.index)}"><b style="width:28px;font-size:18px">${esc(p.index)}</b><span class="grow">${esc(p.name)}</span>${live ? chip(p.index) : ''}</button>`).join('')}</div>
      <button class="btn ghost block" data-act="openWeb" data-url="${esc(`https://codeforces.com/contest/${c.id}/standings`)}">Open standings in my browser</button>`);
    s.body.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act="ctProblem"]');
      if (!b) return;
      if (await importProblem(+b.dataset.cid, b.dataset.idx)) s.close();
    });
  } catch (e) { s.set(`<div class="err">${esc(e.message)}</div>`); }
}
actions.liveContest = (el) => { const c = list.find((x) => x.id === +el.dataset.id); if (c) problemsSheet(c, true); };
actions.pastContest = (el) => { const c = list.find((x) => x.id === +el.dataset.id); if (c) problemsSheet(c, false); };
actions.openWeb = (el) => native.open(el.dataset.url, settings.browser);
