// Shared state for the Android shell: settings, saved problems and code live in localStorage (stable origin inside the app).
export const DEFAULT_TEMPLATE = `#include <bits/stdc++.h>
using namespace std;

#define int long long

void solve() {
    
}

signed main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int t = 1;
    cin >> t;
    while (t--) solve();
    return 0;
}
`;

const DEFAULTS = {
  theme: 'Dark Modern', fontSize: 14, readerFontSize: 17, std: 'c++23', checks: true, handle: '',
  indent: 4, autoClose: true, chips: true, haptics: true,
  hideTags: true, hideRating: true, revealWhenSolved: true,
  readerHighlight: true, readerSentences: true, readerSerif: false,
  browser: 'system', notifyDay: true, notifyQuarter: true, muted: [], registered: [], autoSplit: true, supportDone: false,
};

const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full: ignore */ } };

export const settings = { ...DEFAULTS, ...read('settings', {}) };
export const saveSettings = () => write('settings', settings);

export const app = {
  tab: 'code', seg: 1,               // seg: 0 problem statement, 1 code
  currentId: read('currentId', 'scratch'),
  problems: read('problems', []),
  results: {},                       // test id -> { verdict, output, ms, message }
  open: new Set(),                   // expanded test cards
  diagnostics: [], compiling: false, runningAll: false, lastCompileMs: null, compiledCode: null,
  solvedIDs: new Set(read('solvedIDs', [])),
  pendingReg: null, pendingSubmit: false, engineReady: false,
};

if (!app.problems.some((p) => p.id === 'scratch')) {
  app.problems.unshift({ id: 'scratch', title: 'Scratch pad', url: '', timeLimitMs: 4000, tests: [], updated: Date.now() });
}

export const saveProblems = () => { write('problems', app.problems); write('currentId', app.currentId); };
export const current = () => app.problems.find((p) => p.id === app.currentId) || app.problems[0];
export const getTemplate = () => { const t = localStorage.getItem('template'); return t && t.trim() ? t : DEFAULT_TEMPLATE; };
export const setTemplate = (t) => { try { localStorage.setItem('template', t); } catch { /* ignore */ } };
export const loadCode = (id) => { const c = localStorage.getItem('code:' + id); return c == null ? null : c; };
export const saveCode = (id, code) => { try { localStorage.setItem('code:' + id, code); } catch { /* ignore */ } };
export const noteSolved = (ids) => {
  let changed = false;
  for (const i of ids) if (!app.solvedIDs.has(i)) { app.solvedIDs.add(i); changed = true; }
  if (changed) write('solvedIDs', [...app.solvedIDs]);
  return changed;
};
export const cacheGet = (k) => read('cache:' + k, null);
export const cacheSet = (k, v) => write('cache:' + k, v);
export const uid = () => Math.random().toString(36).slice(2, 10);
