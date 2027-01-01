// Entry point of the Android shell page (tabs, sheets, wiring between the editor / reader / compiler pages and the native bridge).
import { app, settings } from './shell/state.js';
import { $, actions, closeTopSheet, sheetOpen, ICONS } from './shell/ui.js';
import { native } from './shell/native.js';
import * as code from './shell/code.js';
import { renderTests } from './shell/tests.js';
import { renderSubs, loadSubs, startSubsPolling, stopSubsPolling } from './shell/subs.js';
import { renderContests, loadContests, scheduleReminders, confirmPendingRegistration } from './shell/contests.js';
import { renderProfile, loadProfile } from './shell/profile.js';
import { openSettings } from './shell/settings.js';

const TABS = [['code', 'Code', ICONS.code], ['tests', 'Tests', ICONS.tests], ['subs', 'Submissions', ICONS.subs], ['contests', 'Contests', ICONS.cont], ['profile', 'Profile', ICONS.user]];
$('#tabs').innerHTML = TABS.map(([id, label, icon]) => `<button data-tab="${id}" class="${id === app.tab ? 'on' : ''}">${icon}<span>${label}</span></button>`).join('');
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });

const RENDER = { tests: renderTests, subs: renderSubs, contests: renderContests, profile: renderProfile };
function setTab(t) {
  app.tab = t;
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.id === 'p-' + t));
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  if (t === 'subs') startSubsPolling(); else stopSubsPolling();
  if (RENDER[t]) RENDER[t]();
  if (t === 'contests') loadContests();
  if (t === 'profile') loadProfile();
}
document.addEventListener('cf:tab', (e) => setTab(e.detail));
document.addEventListener('cf:refresh', () => { if (app.tab === 'tests') renderTests(); });
document.addEventListener('cf:openSettings', () => openSettings());

// settings changed anywhere -> push to the embedded pages / re-render
document.addEventListener('cf:settings', (e) => {
  const k = e.detail;
  if (['notifyDay', 'notifyQuarter'].includes(k)) scheduleReminders();
  if (k === 'handle') { loadProfile(); if (app.tab === 'subs') loadSubs(); }
  if (k === 'solved' || ['hideTags', 'hideRating', 'revealWhenSolved'].includes(k)) code.renderReader();
  else code.applyAppearance();
  if (app.tab === 'contests') renderContests();
});

// messages from the embedded pages (editor / reader / compiler)
window.addEventListener('message', (e) => {
  const m = e.data;
  if (!m || !m.cfmobile) return;
  if (m.t === 'code') code.onEditorCode(m.code);
  else if (m.t === 'haptic') native.haptic();
});

// on-screen keyboard: the WebView shrinks (adjustResize), so a big height drop means the keyboard is up
let baseH = window.innerHeight, kb = false;
const onResize = () => {
  baseH = Math.max(baseH, window.innerHeight);
  const now = baseH - window.innerHeight > 140;
  if (now === kb) return;
  kb = now;
  $('#app').classList.toggle('kb', kb);
  code.editor().then((ed) => { if (ed.setKeyboardVisible) ed.setKeyboardVisible(kb); });
};
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(() => { baseH = window.innerHeight; onResize(); }, 400));

// called by the Kotlin side
Object.assign(window.shellNative, {
  back() {
    if (sheetOpen()) { closeTopSheet(); return true; }
    if (app.tab !== 'code') { setTab('code'); return true; }
    return false;
  },
  onResume() {
    if (app.pendingSubmit) { app.pendingSubmit = false; setTab('subs'); loadSubs(); }
    else if (app.pendingReg) confirmPendingRegistration();
  },
});

(async function init() {
  code.renderCodeTop();
  code.setSeg(1);
  await code.applyAppearance();
  await code.openProblem(app.currentId);
  code.setSeg(current0());
  setTimeout(() => { loadProfile().catch(() => {}); }, 1500);    // warm the "solved" list so spoilers are hidden correctly
})();
function current0() { return app.problems.find((p) => p.id === app.currentId)?.statementHTML ? 0 : 1; }
window.__cf = { app, settings, setTab, code };   // handy for tests
