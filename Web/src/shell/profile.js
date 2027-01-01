import { app, settings, noteSolved, cacheGet, cacheSet } from './state.js';
import { esc, $, actions, openSheet, ICONS } from './ui.js';
import { userInfo, ratingHistory, allSubmissions } from './cfapi.js';
import { computeStats, rankColor } from './logic.js';
import { importProblem } from './code.js';

let data = null, stats = null, error = '', loading = false;

function ratingSVG(h) {
  const W = 340, H = 160, P = 26;
  const xs = h.map((c) => c.ratingUpdateTimeSeconds), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const ys = h.map((c) => c.newRating), lo = Math.min(...ys) - 100, hi = Math.max(...ys) + 100;
  const X = (t) => P + (W - 2 * P) * (x1 === x0 ? 0.5 : (t - x0) / (x1 - x0));
  const Y = (r) => H - P - (H - 2 * P) * (r - lo) / (hi - lo);
  const pts = h.map((c) => `${X(c.ratingUpdateTimeSeconds).toFixed(1)},${Y(c.newRating).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Rating graph"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2"/>
    ${h.map((c) => `<circle cx="${X(c.ratingUpdateTimeSeconds).toFixed(1)}" cy="${Y(c.newRating).toFixed(1)}" r="3.4" fill="${rankColor(c.newRating)}"/>`).join('')}
    <text x="4" y="14" fill="var(--gutterFg)" font-size="10">${hi}</text><text x="4" y="${H - 6}" fill="var(--gutterFg)" font-size="10">${lo}</text></svg>`;
}

function heatmap(acByDay) {
  const off = new Date().getTimezoneOffset() * 60000;
  const todayDn = Math.floor((Date.now() - off) / 86400000);
  const startDn = todayDn - ((todayDn + 4) % 7) - 52 * 7;      // weeks start on Sunday; day 0 (1970-01-01) was a Thursday
  let cells = '';
  for (let i = 0; i < 53 * 7; i++) {
    const dn = startDn + i;
    if (dn > todayDn) { cells += '<i style="visibility:hidden"></i>'; continue; }
    const n = acByDay.get(dn) || 0;
    const a = n === 0 ? 0 : n === 1 ? 0.4 : n === 2 ? 0.6 : n <= 4 ? 0.8 : 1;
    cells += `<i ${a ? `style="background:rgba(48,209,88,${a})"` : ''}></i>`;
  }
  return `<div class="heat" id="heat">${cells}</div>`;
}

const bars = (arr, colorOf) => {
  const mx = Math.max(1, ...arr.map((b) => b.count));
  return `<div class="bars">${arr.map((b) => `<div class="col"><span class="n">${b.count}</span><div class="bar" style="height:${Math.max(2, Math.round(120 * b.count / mx))}px;background:${colorOf(b)}"></div><span class="l">${esc(b.label)}</span></div>`).join('')}</div>`;
};
const hbars = (arr, total) => { const mx = Math.max(1, ...arr.map((b) => b.count)); return arr.map((b) => `<div class="hbar"><span class="name ellip">${esc(b.label)}</span><span class="fill" style="width:${Math.round(150 * b.count / mx)}px"></span><span class="n">${b.count}${total ? ` · ${Math.round(100 * b.count / total)}%` : ''}</span></div>`).join(''); };

export function renderProfile() {
  const el = $('#p-profile');
  const top = `<div class="top"><h1>Profile</h1><button class="ibtn" data-act="settings" aria-label="Settings">${ICONS.gear}</button></div>`;
  if (!settings.handle) { el.innerHTML = `${top}<div class="empty">Add your Codeforces handle<br><br><button class="btn" data-act="settings">Open settings</button></div>`; return; }
  const u = data && data.user, s = stats;
  if (!u || !s) { el.innerHTML = `${top}<div class="scroll">${error ? `<div class="err">${esc(error)}</div>` : ''}${loading ? '<div class="empty">Loading…</div>' : ''}</div>`; return; }
  const col = rankColor(u.rating);
  let av = (u.titlePhoto || u.avatar || '').trim();
  if (av.startsWith('//')) av = 'https:' + av; else if (av.startsWith('http://')) av = 'https://' + av.slice(7);
  const hist = data.history || [];
  el.innerHTML = `${top}<div class="scroll">
    ${error ? `<div class="err">${esc(error)}</div>` : ''}
    <div class="card"><div class="row"><div class="avatar" style="position:relative;color:${col}">${esc((u.handle || '?')[0].toUpperCase())}${av ? `<img src="${esc(av)}" referrerpolicy="no-referrer" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : ''}</div>
      <div class="grow"><div class="xs b" style="color:${col}">${esc((u.rank || '—').replace(/^./, (c) => c.toUpperCase()))}</div><div class="b" style="font-size:22px;color:${col}">${esc(u.handle)}</div>
      <div class="sm">Rating <b>${u.rating ?? '—'}</b> ${u.maxRating ? `<span class="dim">max ${u.maxRating}</span>` : ''}</div></div></div></div>
    <div class="stats2">
      <div class="stat"><div class="big">🔥 ${s.currentStreak}</div><div>day streak</div><div class="sub">${s.solvedToday ? 'kept today ✓' : s.currentStreak ? 'solve one today!' : ''}</div></div>
      <div class="stat"><div class="big">${s.longestStreak}</div><div>best streak</div><div class="sub">days</div></div>
      <div class="stat"><div class="big">${s.solved}</div><div>problems solved</div><div class="sub">${s.solvedLast30} in 30 days</div></div>
      <div class="stat"><div class="big">${s.activeDays}</div><div>active days</div><div class="sub">${Math.round(s.acceptance * 100)}% accepted</div></div></div>
    <div class="card" style="padding:14px"><b>Rating</b>${hist.length >= 2 ? ratingSVG(hist) : '<div class="dim sm" style="margin-top:6px">The graph appears after your second rated contest.</div>'}</div>
    <div class="card" style="padding:14px"><div style="display:flex;justify-content:space-between"><b>Activity</b><span class="dim sm">${s.accepted} accepted</span></div>${heatmap(s.acByDay)}</div>
    <button class="btn ghost block" data-act="stats">Statistics ›</button>
    ${hist.length ? `<div class="sect">Recent contests</div><div class="card">${hist.slice(-8).reverse().map((c) => `<div class="row"><span class="grow"><span class="sm ellip" style="display:block">${esc(c.contestName)}</span><span class="dim xs">Rank ${c.rank} · ${new Date(c.ratingUpdateTimeSeconds * 1000).toLocaleDateString()}</span></span><b class="${c.newRating >= c.oldRating ? 'ok' : 'bad'}">${c.newRating >= c.oldRating ? '+' : ''}${c.newRating - c.oldRating}</b><b style="color:${rankColor(c.newRating)};width:46px;text-align:right">${c.newRating}</b></div>`).join('')}</div>` : ''}
  </div>`;
  const h = $('#heat'); if (h) h.scrollLeft = h.scrollWidth;
}

export async function loadProfile() {
  if (!settings.handle) { renderProfile(); return; }
  const h = settings.handle;
  const cached = cacheGet('profile:' + h.toLowerCase());
  if (cached && (!data || data.handle !== h)) { data = { ...cached, handle: h }; stats = computeStats(cached.subs); }
  loading = true; renderProfile();
  try {
    const user = await userInfo(h);
    const history = await ratingHistory(h).catch(() => []);
    const subs = await allSubmissions(h);
    data = { user, history, subs, handle: h };
    stats = computeStats(subs);
    cacheSet('profile:' + h.toLowerCase(), { user, history, subs });
    if (noteSolved(stats.solvedIDs)) document.dispatchEvent(new CustomEvent('cf:settings', { detail: 'solved' }));
    error = '';
  } catch (e) { if (!data) error = e.message; }
  loading = false; renderProfile();
}

actions.settings = () => document.dispatchEvent(new Event('cf:openSettings'));
actions.stats = () => {
  const s = stats; if (!s) return;
  const items = [['Submissions', s.totalSubmissions], ['Solved', s.solved], ['Rated solved', s.ratedSolved], ['Accepted rate', Math.round(s.acceptance * 100) + '%'], ['Avg tries / solve', s.avgAttempts ? s.avgAttempts.toFixed(1) : '—'], ['Hardest solved', s.hardest ?? '—']];
  const sheet = openSheet({ title: 'Statistics', body: `<div class="stats2" style="grid-template-columns:1fr 1fr 1fr">${items.map(([k, v]) => `<div class="stat" style="text-align:center"><div class="big" style="font-size:20px">${v}</div><div class="xs dim">${k}</div></div>`).join('')}</div>
    <p class="dim xs">Charts and the unsolved list count rated problems only, computed from your submissions the same way as the CF Analytics browser extension, so the numbers match.</p>
    ${s.byRating.length ? `<div class="card" style="padding:12px"><b>Solved by problem rating</b>${bars(s.byRating, (b) => rankColor(b.rating))}</div>` : ''}
    ${s.byTag.length ? `<div class="card" style="padding:12px"><b>Solved by tag (${s.byTag.length} tags)</b>${hbars(s.byTag)}</div>` : ''}
    ${s.byLetter.length ? `<div class="card" style="padding:12px"><b>Solved by problem letter</b>${bars(s.byLetter, () => '#2dd4bf')}</div>` : ''}
    ${s.verdicts.length ? `<div class="card" style="padding:12px"><b>Verdicts</b>${hbars(s.verdicts.slice(0, 8), s.totalSubmissions)}</div>` : ''}
    ${s.languages.length ? `<div class="card" style="padding:12px"><b>Languages</b>${hbars(s.languages, s.totalSubmissions)}</div>` : ''}
    ${s.unsolved.length ? `<div class="sect">Tried but not solved (${s.unsolved.length})</div><div class="card">${s.unsolved.slice(0, 60).map((p) => `<button class="row" style="width:100%;text-align:left" data-act="unsolvedOpen" data-cid="${p.contestId}" data-idx="${esc(p.index)}"><span class="grow"><span class="sm ellip" style="display:block">${esc(p.id)} · ${esc(p.name)}</span><span class="dim xs">${p.attempts} submission${p.attempts === 1 ? '' : 's'}</span></span>›</button>`).join('')}</div>` : ''}` });
  sheet.body.addEventListener('click', async (e) => { const b = e.target.closest('[data-act="unsolvedOpen"]'); if (b && await importProblem(+b.dataset.cid, b.dataset.idx)) sheet.close(); });
};
