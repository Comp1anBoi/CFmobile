// Dev-only: drives the Android shell page in headless Chromium with a mock of the Kotlin bridge.
// Usage: NODE_PATH=$(npm root -g) node test/shell-test.cjs <screenshot-dir>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', 'dist');
const shots = process.argv[2] || '.';
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.tar': 'application/x-tar' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  fs.readFile(path.join(root, u === '/' ? 'shell.html' : u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(u)] || 'application/octet-stream' }); r.end(d); });
}).listen(8795);

// ---- fixtures served by the mock bridge ----
const NOW = Math.floor(Date.now() / 1000), DAY = 86400;
const P = (i, r, tags) => ({ contestId: 1000, index: i, name: 'Problem ' + i, rating: r, tags });
const sub = (id, off, p, v) => ({ id, contestId: 1000, creationTimeSeconds: NOW - off * DAY, problem: p, programmingLanguage: 'GNU C++23 (64)', verdict: v, passedTestCount: v === 'OK' ? 9 : 1, timeConsumedMillis: 46, memoryConsumedBytes: 0 });
const SUBS = [
  sub(9, 0.001, P('B', 1200, ['dp', 'math']), 'WRONG_ANSWER'),
  sub(8, 0, P('A', 800, ['implementation']), 'OK'), sub(7, 1, P('C', 1500, ['math']), 'OK'), sub(6, 2, P('D', 1700, ['graphs']), 'OK'),
  sub(5, 4, P('E', 1900, ['dp']), 'WRONG_ANSWER'),
];
const CONTESTS = [
  { id: 2001, name: 'Codeforces Round 2001 (Div. 2)', phase: 'BEFORE', durationSeconds: 7200, startTimeSeconds: NOW + 3 * DAY },
  { id: 2000, name: 'Educational Round 2000', phase: 'CODING', durationSeconds: 7200, startTimeSeconds: NOW - 1800 },
  { id: 1999, name: 'Codeforces Round 1999', phase: 'FINISHED', durationSeconds: 7200, startTimeSeconds: NOW - 9 * DAY },
];
const STATEMENT = '<div><p>You are given $$$n$$$ integers. <b>Print</b> their sum.</p></div><div class="input-specification"><div class="section-title">Input</div><p>The first line contains $$$t$$$ ($$$1 \\le t \\le 100$$$). Each test case has $$$n$$$ and then $$$n$$$ integers.</p></div><div class="output-specification"><div class="section-title">Output</div><p>For each test case print one integer.</p></div>';
const IMPORT = { ok: true, title: 'Sum It Up', timeLimitMs: 1000, timeLimit: '1 second', memoryLimit: '256 megabytes', input: 'standard input', output: 'standard output',
  inputs: ['3\n3\n1 2 3\n2\n5 5\n1\n7\n'], outputs: ['6\n10\n7\n'], statement: STATEMENT };
const SOLUTION = `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ int t; cin>>t; while(t--){ int n; cin>>n; long long s=0; for(int i=0;i<n;i++){ long long x; cin>>x; s+=x; } cout<<s<<"\\n"; } }\n`;

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(({ SUBS, CONTESTS, IMPORT }) => {
    window.__opened = []; window.__haptics = 0;
    const reply = (id, ok, payload, ms = 5) => setTimeout(() => window.shellNative.onResult(id, ok, payload), ms);
    const api = (path) => {
      if (path.includes('contest.list')) return CONTESTS;
      if (path.includes('user.status')) return SUBS;
      if (path.includes('user.rating')) return [{ contestId: 1, contestName: 'Round 1', rank: 100, ratingUpdateTimeSeconds: Date.now() / 1000 - 90 * 86400, oldRating: 1000, newRating: 1080 }, { contestId: 2, contestName: 'Round 2', rank: 80, ratingUpdateTimeSeconds: Date.now() / 1000 - 30 * 86400, oldRating: 1080, newRating: 1130 }];
      if (path.includes('user.info')) return [{ handle: 'john_pork', rating: 1130, maxRating: 1203, rank: 'pupil', avatar: '' }];
      if (path.includes('contest.standings')) return { problems: [{ index: 'A', name: 'First' }, { index: 'B', name: 'Second' }] };
      return [];
    };
    window.__bridge = {
      http(id, url) { reply(id, true, JSON.stringify({ status: 'OK', result: api(url) })); },
      webRun(id, url, body, argsJson) {
        if (url.includes('/enter')) return reply(id, true, JSON.stringify({ ok: true, handle: 'john_pork' }));
        if (url.includes('/submission/')) return reply(id, true, JSON.stringify({ ok: true, testCount: 2, input: '3\n4 2\n', answer: '48\n14\n1\n', output: '48\n14\n2\n', checker: "wrong answer 3rd numbers differ - expected: '1', found: '2'" }));
        return reply(id, true, JSON.stringify(IMPORT), 30);
      },
      open(url, b) { window.__opened.push([url, b]); }, copy(t) { window.__copied = t; }, haptic() { window.__haptics++; },
      schedule(j) { window.__sched = JSON.parse(j); }, share(t) { window.__shared = t; },
    };
  }, { SUBS, CONTESTS, IMPORT });

  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8795/shell.html');
  await pg.waitForFunction(() => window.__cf && document.getElementById('f-editor').contentWindow.cf && document.getElementById('f-engine').contentWindow.cfEngine, null, { timeout: 60000 });
  const log = []; const ok = (n, c) => log.push([n, !!c]);
  const txt = (sel) => pg.evaluate((s) => document.querySelector(s)?.innerText || '', sel);
  const tab = async (t) => { await pg.click(`[data-tab="${t}"]`); await pg.waitForTimeout(250); };

  ok('page loads with 5 tabs', (await pg.locator('#tabs button').count()) === 5);

  // ---- profile + settings ----
  await tab('profile');
  ok('profile asks for a handle first', (await txt('#p-profile')).includes('Add your Codeforces handle'));
  await pg.click('#p-profile [data-act="settings"]');
  await pg.fill('[data-k="handle"]', 'john_pork');
  await pg.click('[data-sheet-close]'); await pg.waitForTimeout(1800);
  const prof = await txt('#p-profile');
  ok('profile shows handle, rating and streak', prof.includes('john_pork') && prof.includes('1130') && prof.includes('day streak'));
  ok('heatmap has 371 cells', (await pg.locator('#heat i').count()) === 371);
  await pg.screenshot({ path: path.join(shots, 'android-profile.png') });
  await pg.click('#p-profile [data-act="stats"]'); await pg.waitForTimeout(200);
  const statsTxt = await txt('.sheet');
  ok('statistics: counts above the bars, rated-only', /Solved by problem rating/.test(statsTxt) && (await pg.locator('.sheet .bars .col .n').count()) >= 3 && /Tried but not solved \(2\)/i.test(statsTxt));
  await pg.screenshot({ path: path.join(shots, 'android-stats.png') });
  await pg.click('[data-sheet-close]');

  // ---- import a problem ----
  await tab('code');
  await pg.click('[data-act="problems"]');
  await pg.fill('#imp-url', 'https://codeforces.com/contest/1900/problem/A');
  await pg.click('[data-act="doImport"]'); await pg.waitForTimeout(800);
  ok('import opens the problem statement', (await pg.evaluate(() => window.__cf.app.seg)) === 0 && (await pg.evaluate(() => window.__cf.app.currentId)) === '1900A');
  const readerTxt = await pg.evaluate(() => document.getElementById('f-reader').contentDocument.body.innerText);
  ok('reader shows the statement in CF order', readerTxt.includes('Sum It Up') && readerTxt.indexOf('INPUT') < readerTxt.indexOf('OUTPUT'));
  ok('tags/rating chip is hidden by default or absent', !readerTxt.includes('★'));
  await pg.screenshot({ path: path.join(shots, 'android-problem.png') });

  // ---- tests tab: split samples, run with the real on-device compiler ----
  await tab('tests');
  const labels = await pg.evaluate(() => [...document.querySelectorAll('#p-tests .card b.grow')].map((e) => e.innerText));
  ok('sample split into 3 cases + combined', labels.length === 4 && labels[0].includes('case 1') && labels[3].includes('all cases together'));
  await tab('code');
  await pg.click('[data-act="seg"][data-n="1"]');
  await pg.evaluate((c) => document.getElementById('f-editor').contentWindow.cf.setCode(c), SOLUTION);
  await pg.click('#code-top [data-act="runall"]');
  await pg.waitForFunction(() => { const a = window.__cf.app; const ts = a.problems.find((p) => p.id === a.currentId).tests; return !a.runningAll && ts.length && ts.every((t) => a.results[t.id] && a.results[t.id].verdict !== 'running'); }, null, { timeout: 90000 });
  const verdicts = await pg.evaluate(() => { const a = window.__cf.app; return a.problems.find((p) => p.id === a.currentId).tests.map((t) => a.results[t.id].verdict); });
  ok('all 4 tests AC with the real compiler', verdicts.join() === 'AC,AC,AC,AC');
  await pg.screenshot({ path: path.join(shots, 'android-tests.png') });

  // ---- submit via the browser ----
  await pg.click('#p-tests [data-act="submit"]');
  await pg.click('.sheet button:has-text("Copy code")');
  const copied = await pg.evaluate(() => window.__copied), opened = await pg.evaluate(() => window.__opened.at(-1));
  ok('submit copies the code and opens the submit page', copied.includes('int main') && opened[0] === 'https://codeforces.com/contest/1900/submit/A');
  await pg.evaluate(() => window.shellNative.onResume()); await pg.waitForTimeout(500);
  ok('returning from the browser jumps to Submissions', (await pg.evaluate(() => window.__cf.app.tab)) === 'subs');

  // ---- submissions + failed-test details ----
  const subsTxt = await txt('#p-subs');
  ok('submissions list with verdicts', subsTxt.includes('Accepted') && subsTxt.includes('Wrong answer on test 2'));
  await pg.locator('#p-subs [data-act="subDetail"]').first().click(); await pg.waitForTimeout(500);
  const det = await txt('.sheet');
  ok('failed-test explanation', det.includes('your 3rd number was 2, expected 1') && det.includes('on line 3 of your output'));
  await pg.screenshot({ path: path.join(shots, 'android-detail.png') });
  await pg.click('[data-sheet-close]');
  await pg.screenshot({ path: path.join(shots, 'android-subs.png') });

  // ---- contests ----
  await tab('contests'); await pg.waitForTimeout(400);
  const cTxt = await txt('#p-contests');
  ok('contests: live, upcoming, past', cTxt.includes('LIVE') && cTxt.includes('Round 2001') && cTxt.includes('Round 1999'));
  ok('reminders scheduled (24h + 15m)', (await pg.evaluate(() => window.__sched || [])).length === 2);
  await pg.click('#p-contests [data-act="register"]');
  const reg = await pg.evaluate(() => window.__opened.at(-1));
  ok('register opens the registration page in the browser', reg[0] === 'https://codeforces.com/contestRegistration/2001');
  await pg.evaluate(() => window.shellNative.onResume()); await pg.waitForTimeout(200);
  await pg.click('.sheet button:has-text("Yes, I registered")'); await pg.waitForTimeout(200);
  ok('Registered badge appears', (await txt('#p-contests')).includes('Registered'));
  await pg.screenshot({ path: path.join(shots, 'android-contests.png') });

  // ---- keyboard + back button ----
  await tab('code'); await pg.click('[data-act="seg"][data-n="1"]');
  await pg.setViewportSize({ width: 390, height: 440 }); await pg.waitForTimeout(400);
  ok('keyboard up: tab bar hides, shortcut bar shows', (await pg.evaluate(() => document.getElementById('app').classList.contains('kb'))) && (await pg.evaluate(() => document.getElementById('f-editor').contentDocument.getElementById('keys').classList.contains('up'))));
  await pg.screenshot({ path: path.join(shots, 'android-keyboard.png') });
  await pg.setViewportSize({ width: 390, height: 800 }); await pg.waitForTimeout(300);
  ok('keyboard down: tab bar returns', !(await pg.evaluate(() => document.getElementById('app').classList.contains('kb'))));
  await pg.click('[data-act="problems"]');
  ok('back closes a sheet first', (await pg.evaluate(() => window.shellNative.back())) === true && (await pg.locator('.sheet').count()) === 0);
  await tab('tests');
  ok('back from another tab returns to Code', (await pg.evaluate(() => window.shellNative.back())) === true && (await pg.evaluate(() => window.__cf.app.tab)) === 'code');
  ok('back on Code lets the app close', (await pg.evaluate(() => window.shellNative.back())) === false);

  for (const [n, v] of log) console.log(v ? 'PASS' : 'FAIL', n);
  console.log('errors:', JSON.stringify(errs.slice(0, 6)));
  await b.close(); srv.close();
  process.exit(log.every(([, v]) => v) && !errs.length ? 0 : 1);
})();
