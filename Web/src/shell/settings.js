import { settings, saveSettings, getTemplate, setTemplate, DEFAULT_TEMPLATE } from './state.js';
import { esc, $, actions, openSheet, toast } from './ui.js';
import { native } from './native.js';
import { WHOAMI } from './cfapi.js';
import { THEMES } from '../themes.js';

const REPO = 'https://github.com/Aerialsamurai/cfmobile';
export const APK_URL = REPO + '/releases/latest/download/CFMobile.apk';
const changed = (k) => { saveSettings(); document.dispatchEvent(new CustomEvent('cf:settings', { detail: k })); };

export function openSettings() {
  const tog = (k, label) => `<label class="tog"><span>${label}</span><input type="checkbox" data-k="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  const sel = (k, label, opts) => `<div class="field"><label>${label}</label><select data-k="${k}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(settings[k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  const num = (k, label, min, max) => `<div class="field"><label>${label}</label><input type="number" inputmode="numeric" min="${min}" max="${max}" data-k="${k}" value="${settings[k]}"></div>`;
  const body = `
    <div class="sect">Codeforces</div>
    <div class="field"><label>Your handle</label><input data-k="handle" autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(settings.handle)}" placeholder="your_handle"></div>
    <button class="btn ghost block" data-act="login">Log in to Codeforces (in the app)</button>
    <p class="dim xs">Optional. It lets the app read your failed-test details. Your password is typed on codeforces.com itself and never stored by this app. Prefer your own browser (with its saved passwords)? Skip this; Register and Submit open your browser instead.</p>
    <div class="sect">Browser</div>
    ${sel('browser', 'Open Codeforces pages in', [['system', 'System default'], ['brave', 'Brave'], ['chrome', 'Chrome'], ['firefox', 'Firefox'], ['edge', 'Edge']])}
    <button class="btn ghost block" data-act="testBrowser">Test: open codeforces.com now</button>
    <div class="sect">Editor</div>
    ${sel('theme', 'Theme', Object.keys(THEMES).map((n) => [n, n]))}
    ${num('fontSize', 'Code font size', 10, 24)}${num('readerFontSize', 'Problem text size', 13, 26)}
    ${sel('indent', 'Indent', [[2, '2 spaces'], [4, '4 spaces']])}
    ${tog('autoClose', 'Auto-close brackets & quotes')}${tog('chips', 'I/O and loop snippets on the ⋯ page')}${tog('haptics', 'Vibrate on shortcut keys')}
    <div class="sect">Compiler</div>
    ${sel('std', 'C++ standard', [['c++23', 'C++23'], ['c++20', 'C++20'], ['c++17', 'C++17'], ['c++14', 'C++14']])}
    ${tog('checks', 'Catch overflow & out-of-bounds while testing')}
    <div class="sect">Spoilers</div>
    ${tog('hideTags', 'Hide problem tags')}${tog('hideRating', 'Hide problem rating')}${tog('revealWhenSolved', "Show them again once I've solved it")}
    <div class="sect">Reading problems</div>
    ${tog('readerHighlight', 'Bold key words (print, minimum, exactly…)')}${tog('readerSentences', 'One sentence per line (Input / Output)')}${tog('readerSerif', 'Serif font')}${tog('autoSplit', 'Split multi-case samples')}
    <div class="sect">Contest reminders</div>
    ${tog('notifyDay', '24 hours before')}${tog('notifyQuarter', '15 minutes before')}
    <div class="sect">Template</div>
    <div class="field"><textarea id="tpl" rows="9" autocapitalize="none" autocorrect="off" spellcheck="false">${esc(getTemplate())}</textarea></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="saveTpl">Save template</button><label class="btn ghost" style="cursor:pointer">Import file<input id="tpl-file" type="file" accept=".cpp,.cc,.txt,text/*" style="display:none"></label><button class="btn ghost" data-act="resetTpl">Reset</button></div>
    <div class="sect">Support CF Mobile</div>
    <div class="card"><button class="row" style="width:100%;text-align:left" data-act="star">⭐ Star on GitHub</button><button class="row" style="width:100%;text-align:left" data-act="shareApp">↗ Share the app with a friend</button><button class="row" style="width:100%;text-align:left" data-act="bug">🐞 Report a bug or suggest a feature</button></div>
    <p class="dim xs" style="text-align:center">CF Mobile for Android · free and open source</p>`;
  const s = openSheet({ title: 'Settings', body });
  const onInput = (e) => {
    const t = e.target, k = t.dataset && t.dataset.k;
    if (!k) return;
    let v = t.type === 'checkbox' ? t.checked : t.value;
    if (t.type === 'number' || typeof settings[k] === 'number') v = Number(v) || settings[k];
    settings[k] = v; changed(k);
  };
  s.body.addEventListener('change', onInput);
  s.body.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.k === 'handle') onInput(e); });
  $('#tpl-file', s.body).addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    $('#tpl', s.body).value = await f.text(); toast('Loaded. Press Save template.');
  });
  return s;
}

actions.saveTpl = () => { setTemplate($('#tpl').value); toast('Template saved. New problems will use it.'); };
actions.resetTpl = () => { $('#tpl').value = DEFAULT_TEMPLATE; setTemplate(DEFAULT_TEMPLATE); toast('Template reset.'); };
actions.testBrowser = () => native.open('https://codeforces.com', settings.browser);
actions.star = () => native.open(REPO, settings.browser);
actions.bug = () => native.open(REPO + '/issues', settings.browser);
actions.shareApp = () => native.share('CF Mobile — solve Codeforces problems on your phone: ' + APK_URL);
actions.login = async () => {
  try {
    const r = JSON.parse(await native.webRun('https://codeforces.com/enter', WHOAMI, {}, true));
    if (r.ok) { settings.handle = r.handle; const i = document.querySelector('[data-k="handle"]'); if (i) i.value = r.handle; changed('handle'); toast('Logged in as ' + r.handle); }
  } catch (e) { if (String(e.message) !== 'closed') toast('Login failed: ' + e.message); }
};
