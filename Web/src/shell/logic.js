// Pure logic shared by the Android shell (ports of SampleSplitter / FailureExplainer / StatsEngine / CFAPI helpers from the Swift app).
// No DOM here so it can be unit-tested in Node.

// ---------- Codeforces helpers ----------
export function parseProblemURL(text) {
  const pats = [
    /codeforces\.(?:com|es)\/(?:contest|gym)\/(\d+)\/problem\/([A-Za-z0-9]+)/,
    /codeforces\.(?:com|es)\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/,
  ];
  for (const p of pats) { const m = text.match(p); if (m) return { contestId: +m[1], index: m[2].toUpperCase() }; }
  return null;
}

export function verdictText(v) {
  switch (v) {
    case undefined: case null: case 'TESTING': return 'Running';
    case 'OK': return 'Accepted';
    case 'WRONG_ANSWER': return 'Wrong answer';
    case 'TIME_LIMIT_EXCEEDED': return 'Time limit';
    case 'MEMORY_LIMIT_EXCEEDED': return 'Memory limit';
    case 'RUNTIME_ERROR': return 'Runtime error';
    case 'COMPILATION_ERROR': return 'Compile error';
    case 'IDLENESS_LIMIT_EXCEEDED': return 'Idleness limit';
    case 'PRESENTATION_ERROR': return 'Presentation error';
    case 'SKIPPED': return 'Skipped';
    case 'CHALLENGED': return 'Hacked';
    case 'REJECTED': return 'Rejected';
    default: return String(v).replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

export function rankColor(rating) {
  if (rating == null) return '#8e8e93';
  if (rating < 1200) return '#8e8e93';
  if (rating < 1400) return '#30d158';
  if (rating < 1600) return '#64d2ff';
  if (rating < 1900) return '#0a84ff';
  if (rating < 2100) return '#bf5af2';
  if (rating < 2400) return '#ff9f0a';
  return '#ff453a';
}

// ---------- sample splitting ("t" test cases on the first line -> one test per case) ----------
const sampleLines = (s) => {
  const l = s.replace(/\r/g, '').split('\n');
  while (l.length && !l[l.length - 1].trim()) l.pop();
  return l;
};
const ints = (line) => line.split(/[ \t]+/).filter(Boolean).map((t) => (/^-?\d+$/.test(t) ? parseInt(t, 10) : null)).filter((x) => x !== null);

function groupLines(body, t, sizes) {
  if (sizes && sizes.length) {
    const full = sizes.length === 1 ? Array(t).fill(sizes[0]) : sizes;
    if (full.length !== t || full.some((n) => n <= 0) || full.reduce((a, b) => a + b, 0) !== body.length) return null;
    const out = []; let at = 0;
    for (const n of full) { out.push(body.slice(at, at + n)); at += n; }
    return out;
  }
  if (body.length % t === 0) {
    const n = body.length / t;
    const groups = Array.from({ length: t }, (_, i) => body.slice(i * n, (i + 1) * n));
    const shape = new Set(groups.map((g) => ints(g[0]).length));
    if (shape.size === 1) return groups;
  }
  for (let ti = 0; ti < 3; ti++) {
    for (const extra of [0, 1]) {
      const out = []; let at = 0, ok = true;
      for (let k = 0; k < t; k++) {
        if (at >= body.length) { ok = false; break; }
        const h = ints(body[at]);
        if (h.length <= ti || h[ti] < 0 || h[ti] > body.length) { ok = false; break; }
        const size = 1 + h[ti] + extra;
        if (at + size > body.length) { ok = false; break; }
        out.push(body.slice(at, at + size)); at += size;
      }
      if (ok && at === body.length) return out;
    }
  }
  return null;
}

/** Returns [{input, expected}] (one per case) or null when the sample isn't a safe multi-case sample. */
export function splitSample(input, expected, sizes = null) {
  const ls = sampleLines(input);
  if (!ls.length) return null;
  const t = /^\s*\d+\s*$/.test(ls[0]) ? parseInt(ls[0], 10) : NaN;
  if (!(t >= 2 && t <= 500)) return null;
  const body = ls.slice(1);
  if (!body.length) return null;
  const groups = groupLines(body, t, sizes);
  if (!groups) return null;
  const outLines = sampleLines(expected);
  let outs = Array(t).fill('');
  if (outLines.length === t) outs = outLines;
  else if (outLines.length && outLines.length % t === 0) {
    const n = outLines.length / t;
    outs = Array.from({ length: t }, (_, i) => outLines.slice(i * n, (i + 1) * n).join('\n'));
  }
  return groups.map((g, i) => ({ input: '1\n' + g.join('\n') + '\n', expected: outs[i] ? outs[i] + '\n' : '' }));
}

// ---------- explain a failed test ----------
const ordinal = (n) => {
  const m100 = n % 100;
  if (m100 >= 11 && m100 <= 13) return n + 'th';
  return n + (['th', 'st', 'nd', 'rd'][n % 10 > 3 ? 0 : n % 10] || 'th');
};
const lineOfToken = (n, text) => {
  let seen = 0;
  const ls = text.replace(/\r/g, '').split('\n');
  for (let i = 0; i < ls.length; i++) { seen += ls[i].split(/[ \t]+/).filter(Boolean).length; if (seen >= n) return i + 1; }
  return null;
};

export function explainFailure({ verdict, passed = 0, detail = null }) {
  const testNo = detail && detail.testCount > 0 ? detail.testCount : passed + 1;
  const T = 'Test ' + testNo;
  const checker = ((detail && detail.checker) || '').trim();
  switch (verdict) {
    case 'TIME_LIMIT_EXCEEDED': return { headline: T + ' · too slow', detail: "Your program didn't finish within the time limit on this test." };
    case 'MEMORY_LIMIT_EXCEEDED': return { headline: T + ' · used too much memory', detail: null };
    case 'RUNTIME_ERROR': return { headline: T + ' · your program crashed', detail: 'Usually an out-of-range index, division by zero, or infinite recursion.' };
    case 'IDLENESS_LIMIT_EXCEEDED': return { headline: T + ' · program waited for input that never came', detail: null };
    case 'COMPILATION_ERROR': return { headline: "Didn't compile on Codeforces", detail: 'Check the language and compiler flags; your code compiled here.' };
    default: break;
  }
  let m = checker.match(/(\d+)(?:st|nd|rd|th) (number|word|line|token|integer|double|float)s? differ[\s\S]*?expected: '([\s\S]*?)', found: '([\s\S]*?)'/);
  if (m) {
    const k = +m[1];
    const kind = m[2] === 'line' ? 'line' : (m[2] === 'word' || m[2] === 'token' ? 'word' : 'number');
    let extra = null;
    if (kind !== 'line' && detail && detail.output) { const ln = lineOfToken(k, detail.output); if (ln) extra = `That's on line ${ln} of your output.`; }
    return { headline: `${T} · your ${ordinal(k)} ${kind} was ${m[4]}, expected ${m[3]}`, detail: extra };
  }
  m = checker.match(/expected:? '?([\s\S]*?)'?,? found:? '?([\s\S]*?)'?(?: \[(\d+)(?:st|nd|rd|th) (?:token|word|number)\])?$/);
  if (m) {
    let head = `${T} · you printed ${m[2]}, expected ${m[1]}`, extra = null;
    if (m[3]) {
      head = `${T} · your ${ordinal(+m[3])} value was ${m[2]}, expected ${m[1]}`;
      if (detail && detail.output) { const ln = lineOfToken(+m[3], detail.output); if (ln) extra = `That's on line ${ln} of your output.`; }
    }
    return { headline: head, detail: extra };
  }
  const lc = checker.toLowerCase();
  if (lc.includes('extra') || lc.includes('unexpected end') || lc.includes('premature')) return { headline: T + ' · wrong amount of output', detail: checker };
  if (checker) return { headline: `${T} · ${checker.replace('wrong answer ', '')}`, detail: null };
  return { headline: T + ' · wrong answer', detail: null };
}

// ---------- profile statistics (same rules as the CF Analytics extension: rated problems only) ----------
const dayNumber = (tsSeconds) => {
  const d = new Date(tsSeconds * 1000);
  return Math.floor((tsSeconds * 1000 - d.getTimezoneOffset() * 60000) / 86400000);
};
export const normalizeLanguage = (l) => {
  const s = l.toLowerCase();
  if (s.includes('c++')) return 'C++';
  if (s.includes('pypy')) return 'PyPy';
  if (s.includes('python')) return 'Python';
  if (s.includes('kotlin')) return 'Kotlin';
  if (s.includes('javascript') || s.includes('node')) return 'JavaScript';
  if (s.includes('java')) return 'Java';
  if (s.includes('rust')) return 'Rust';
  if (/\bgo\b/.test(s)) return 'Go';
  if (s.includes('c#') || s.includes('mono')) return 'C#';
  if (s.startsWith('gnu c')) return 'C';
  return l.slice(0, 14);
};
const letterOf = (index) => { const c = (index || '?').toUpperCase()[0]; return c > 'G' ? 'H+' : c; };

export function computeStats(subs, nowMs = Date.now()) {
  const sorted = [...subs].sort((a, b) => a.creationTimeSeconds - b.creationTimeSeconds);
  const solved = new Map(), firstAC = new Map(), failures = new Map(), failedBefore = new Map(), subCount = new Map();
  const lastAttempt = new Map(), refs = new Map(), verdicts = new Map(), langs = new Map(), acDays = new Map();
  let accepted = 0;
  for (const s of sorted) {
    const key = `${s.problem.contestId || 0}${s.problem.index}`;
    refs.set(key, s.problem); lastAttempt.set(key, s.creationTimeSeconds);
    subCount.set(key, (subCount.get(key) || 0) + 1);
    const v = s.verdict || 'TESTING';
    verdicts.set(v, (verdicts.get(v) || 0) + 1);
    const lang = normalizeLanguage(s.programmingLanguage || '');
    langs.set(lang, (langs.get(lang) || 0) + 1);
    if (v === 'OK') {
      accepted++;
      const day = dayNumber(s.creationTimeSeconds);
      acDays.set(day, (acDays.get(day) || 0) + 1);
      if (!solved.has(key)) { solved.set(key, s.problem); firstAC.set(key, s.creationTimeSeconds); failedBefore.set(key, failures.get(key) || 0); }
    } else if (v !== 'TESTING' && v !== 'COMPILATION_ERROR' && !solved.has(key)) {
      failures.set(key, (failures.get(key) || 0) + 1);
    }
  }
  const st = { totalSubmissions: subs.length, accepted, solved: solved.size, solvedIDs: new Set(solved.keys()) };
  st.acceptance = subs.length ? accepted / subs.length : 0;
  st.avgAttempts = failedBefore.size ? [...failedBefore.values()].reduce((a, b) => a + b, 0) / failedBefore.size + 1 : 0;
  const ratings = [...solved.values()].map((p) => p.rating).filter(Boolean);
  st.hardest = ratings.length ? Math.max(...ratings) : null;
  const cutoff = nowMs / 1000 - 30 * 86400;
  st.solvedLast30 = [...firstAC.values()].filter((t) => t >= cutoff).length;
  st.acByDay = acDays; st.activeDays = acDays.size;

  const today = dayNumber(nowMs / 1000);
  const days = [...acDays.keys()].sort((a, b) => a - b);
  let longest = 0, run = 0, prev = null;
  for (const d of days) { run = prev !== null && d === prev + 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = d; }
  st.longestStreak = longest;
  st.solvedToday = acDays.has(today);
  let cursor = st.solvedToday ? today : today - 1, cur = 0;
  while (acDays.has(cursor)) { cur++; cursor--; }
  st.currentStreak = cur;

  // CF Analytics rule: only RATED problems appear in the charts and the unsolved list
  const rated = (p) => (p.rating || 0) > 0;
  const ratedSolved = [...solved.values()].filter(rated);
  st.ratedSolved = ratedSolved.length;
  const count = (arr, f) => { const m = new Map(); for (const x of arr) for (const k of f(x)) m.set(k, (m.get(k) || 0) + 1); return m; };
  st.byRating = [...count(ratedSolved, (p) => [p.rating])].sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ label: String(k), count: v, rating: k }));
  st.byTag = [...count(ratedSolved, (p) => p.tags || [])].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => ({ label: k, count: v }));
  st.byLetter = [...count(ratedSolved, (p) => [letterOf(p.index)])].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => ({ label: k, count: v }));
  st.verdicts = [...verdicts].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: verdictText(k === 'TESTING' ? null : k), count: v }));
  st.languages = [...langs].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => ({ label: k, count: v }));
  st.unsolved = [...subCount].filter(([k]) => !solved.has(k) && refs.get(k) && rated(refs.get(k)) && refs.get(k).contestId)
    .map(([k, n]) => ({ id: k, contestId: refs.get(k).contestId, index: refs.get(k).index, name: refs.get(k).name, attempts: n, last: lastAttempt.get(k) }))
    .sort((a, b) => b.last - a.last);
  return st;
}
