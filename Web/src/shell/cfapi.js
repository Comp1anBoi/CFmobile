import { native } from './native.js';
import { parseProblemURL } from './logic.js';
export { parseProblemURL };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Codeforces allows ~1 call / 2 s: wait and retry when it says so. */
export async function cfGet(path, params = {}) {
  const url = 'https://codeforces.com/api/' + path + (Object.keys(params).length ? '?' + new URLSearchParams(params) : '');
  for (let attempt = 0; attempt < 3; attempt++) {
    const text = await native.http(url);
    let j;
    try { j = JSON.parse(text); } catch { throw new Error('Codeforces returned an unexpected response (it may be busy). Try again.'); }
    if (j.status === 'OK') return j.result;
    if (/limit exceeded/i.test(j.comment || '')) { await sleep(2300 * (attempt + 1)); continue; }
    throw new Error(j.comment || 'Codeforces API error');
  }
  throw new Error('Codeforces is busy (rate limit). Try again in a moment.');
}
export const contests = () => cfGet('contest.list', { gym: 'false' });
export const submissions = (handle, count = 40) => cfGet('user.status', { handle, from: 1, count });
export const allSubmissions = (handle) => cfGet('user.status', { handle });
export const userInfo = async (handle) => { const l = await cfGet('user.info', { handles: handle }); if (!l.length) throw new Error('No such user: ' + handle); return l[0]; };
export const ratingHistory = (handle) => cfGet('user.rating', { handle });
export const contestProblems = async (id) => (await cfGet('contest.standings', { contestId: id, from: 1, count: 1 })).problems;
export const problemURL = (cid, idx) => `https://codeforces.com/contest/${cid}/problem/${idx}`;

// scripts that run on codeforces.com pages (shared with the iOS app)
const scriptCache = new Map();
export async function script(name) {
  if (!scriptCache.has(name)) scriptCache.set(name, await (await fetch('scripts/' + name + '.js')).text());
  return scriptCache.get(name);
}
export const WHOAMI = `var a = document.querySelector('#header a[href^="/profile/"], .lang-chooser a[href^="/profile/"]'); var h = a ? a.textContent.trim() : ''; return JSON.stringify({ ok: !!h, handle: h });`;
