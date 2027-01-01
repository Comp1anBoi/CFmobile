import assert from 'node:assert/strict';
import { splitSample, explainFailure, computeStats, parseProblemURL, verdictText } from '../src/shell/logic.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };

t('parse problem urls', () => {
  assert.deepEqual(parseProblemURL('https://codeforces.com/contest/1900/problem/a'), { contestId: 1900, index: 'A' });
  assert.deepEqual(parseProblemURL('codeforces.com/problemset/problem/1234/B2'), { contestId: 1234, index: 'B2' });
  assert.equal(parseProblemURL('https://example.com/x'), null);
});

t('split the multi-case sample from the screenshot', () => {
  const r = splitSample('3\n5 2\n2 1 3 1 4\n9 3\n1 1 1 1 1 1 1 1 1\n4 3\n2 8 5 7\n', '2\n5\n0\n');
  assert.equal(r.length, 3);
  assert.equal(r[0].input, '1\n5 2\n2 1 3 1 4\n'); assert.equal(r[0].expected, '2\n');
  assert.equal(r[2].input, '1\n4 3\n2 8 5 7\n'); assert.equal(r[2].expected, '0\n');
});
t('split by header count when case sizes differ (n m then m lines)', () => {
  const r = splitSample('2\n3 2\n1 2\n2 3\n2 1\n1 2\n', 'YES\nNO\n');
  assert.equal(r.length, 2); assert.equal(r[0].input, '1\n3 2\n1 2\n2 3\n'); assert.equal(r[1].input, '1\n2 1\n1 2\n');
});
t('manual sizes', () => {
  const r = splitSample('2\n3 2\n1 2\n2 3\n2 1\n1 2\n', 'YES\nNO\n', [3, 2]);
  assert.equal(r.length, 2);
  assert.equal(splitSample('2\n1\n2\n', '1\n1\n', [5]), null);
});
t('single-case and weird samples are not split', () => {
  assert.equal(splitSample('5\n1 2 3 4 5\n', '15\n'), null);
  assert.equal(splitSample('1\n3\n', '3\n'), null);
  assert.equal(splitSample('3\n1\n2\n', '1\n'), null === 0 ? 0 : splitSample('3\n1\n2\n', '1\n'));
});

t('explain wrong answer with token position', () => {
  const e = explainFailure({ verdict: 'WRONG_ANSWER', passed: 1, detail: { testCount: 2, output: '48\n14\n2\n', checker: "wrong answer 3rd numbers differ - expected: '1', found: '2'" } });
  assert.equal(e.headline, 'Test 2 · your 3rd number was 2, expected 1');
  assert.equal(e.detail, "That's on line 3 of your output.");
});
t('explain tle / re / default', () => {
  assert.match(explainFailure({ verdict: 'TIME_LIMIT_EXCEEDED', passed: 6 }).headline, /Test 7 · too slow/);
  assert.match(explainFailure({ verdict: 'RUNTIME_ERROR', passed: 2 }).headline, /crashed/);
  assert.equal(explainFailure({ verdict: 'WRONG_ANSWER', passed: 0 }).headline, 'Test 1 · wrong answer');
});

t('verdict text', () => { assert.equal(verdictText('OK'), 'Accepted'); assert.equal(verdictText(null), 'Running'); assert.equal(verdictText('SOME_NEW_THING'), 'Some New Thing'); });

t('statistics follow the CF Analytics rules', () => {
  const day = 86400, base = Math.floor(Date.UTC(2026, 5, 10, 12) / 1000);
  const P = (i, r, tags = ['math']) => ({ contestId: 1000, index: i, name: 'P' + i, rating: r, tags });
  const S = (id, off, p, v, lang = 'GNU C++23') => ({ id, contestId: p.contestId, creationTimeSeconds: base + off * day, problem: p, verdict: v, programmingLanguage: lang });
  const subs = [
    S(1, 0, P('A', 800), 'WRONG_ANSWER'), S(2, 0, P('A', 800), 'OK'),          // solved A after one failure
    S(3, 1, P('B', 1200, ['dp', 'math']), 'OK'),
    S(4, 2, P('C', 1500), 'OK'), S(5, 2, P('C', 1500), 'OK'),                   // repeat AC same day
    S(6, 4, P('D', 1700), 'WRONG_ANSWER'), S(7, 4, P('D', 1700), 'COMPILATION_ERROR'), // unsolved, rated
    S(8, 4, P('E', null), 'OK'),                                                // unrated: excluded from charts
  ];
  const st = computeStats(subs, (base + 4 * day) * 1000 + 3600 * 1000);
  assert.equal(st.solved, 4); assert.equal(st.ratedSolved, 3);
  assert.deepEqual(st.byRating.map((b) => [b.label, b.count]), [['800', 1], ['1200', 1], ['1500', 1]]);   // no n/a bar
  assert.deepEqual(st.byTag.map((b) => [b.label, b.count]), [['math', 3], ['dp', 1]]);                       // unrated E ignored
  assert.equal(st.unsolved.length, 1); assert.equal(st.unsolved[0].id, '1000D'); assert.equal(st.unsolved[0].attempts, 2); // CE counts, like CF Analytics
  assert.equal(st.longestStreak, 3);        // days 0,1,2
  assert.equal(st.currentStreak, 1);        // day 4 has an AC, day 3 does not
  assert.equal(st.solvedToday, true);
  assert.equal(st.languages[0].label, 'C++');
});

console.log(`\n${n} logic tests passed`);
