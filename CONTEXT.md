# CF Mobile — project context (read this first)

A handoff file so anyone (or a future Claude session) can resume work without the old chat.
Last updated: 2027-01-02. Secrets are **not** stored here (see "Signing & secrets").

## 1. What this is
**CF Mobile** lets you solve Codeforces problems on a phone: read the statement, write C++ in a real editor, compile and test on-device, submit, and track submissions, contests and stats. It is free and open source, built for personal use first, shared publicly on GitHub.

- **iPhone app** (SwiftUI + web views) — full feature set. Distributed as an unsigned `.ipa`, sideloaded with Sideloadly/AltStore using a free Apple ID.
- **Android app** (Kotlin WebView shell + the same web pages) — core features; built 2027-01-01. Distributed as an `.apk`.
- The C++ compiler is **Clang 22 compiled to WebAssembly** (`@yowasp/clang`), running inside the web view. No server, works offline.

## 2. GitHub / distribution info
| | |
|---|---|
| Repository | https://github.com/Comp1anBoi/CFmobile (public, default branch `main`) |
| Former address | `Aerialsamurai/cfmobile` (and earlier `Aerialsamurai/CF_phone`); GitHub redirects these. **A Claude Code session that was attached under the old name can only reach the repo via the old name** (`Aerialsamurai/cfmobile`); the new name returns 403 there. |
| Android download | https://github.com/Comp1anBoi/CFmobile/releases/latest/download/CFMobile.apk |
| iPhone download | https://github.com/Comp1anBoi/CFmobile/releases/latest/download/CFMobile.ipa |
| Release | A single rolling release tagged `latest`, recreated on every successful build on `main`. (Because it is recreated, per-asset download counts reset; the user decided not to track downloads.) |
| Workflow | `.github/workflows/build.yml`, name "Build apps (iPhone IPA + Android APK)". Jobs: `ios` (macOS, xcodegen + xcodebuild, unsigned IPA), `android` (Ubuntu, Gradle 8.9, JDK 17), `release` (publishes whatever succeeded). Runs on push to `main` (ignoring `**.md`, `LICENSE`) and manually via *Run workflow*. Commit with `[skip ci]` to avoid a build. |
| Typical build time | iOS ≈ 1.5 min, Android ≈ 1.5–3 min |

### Signing & secrets (Android)
Android only installs an update over an installed app if both are signed with the **same key**. The workflow signs the release APK with a permanent key when these four **repository secrets** exist (Settings → Secrets and variables → Actions):
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (= `cfmobile`), `ANDROID_KEY_PASSWORD`.
Without them it falls back to a temporary debug key (fine to try, cannot be updated in place). The owner added the secrets on 2027-01-02 and the next build was verified to be signed with the permanent key. Its certificate SHA-256 fingerprint (public, safe to keep) is `4D:DA:C8:05:08:AA:5E:5E:8A:22:73:22:2D:5B:91:49:A3:4A:D2:4C:EB:FF:71:C0:71:D7:8D:22:A9:54:B7:E2`; any release APK should show the same one. APKs built before that date used a temporary key, so people on those must uninstall once.
**The keystore file (`cfmobile-release.jks`) lives only with the owner. Never commit it or its password** (`.gitignore` excludes `*.jks`). If it is lost, existing Android users must uninstall once and a new key must be created.

### Access limits seen in Claude Code sessions (so you don't waste time)
- `gh` REST works for attached repos; GraphQL, repository **settings**, and **Actions secrets** endpoints are blocked by the proxy (secrets must be added by the owner in the GitHub web UI).
- `raw.githubusercontent.com` and the GitHub search API are reachable; `codeforces.com`, `play.google.com`, jsDelivr and GitHub file-tree APIs for non-attached repos are not. So nothing that needs the live Codeforces site could be tested from the sandbox.
- A new cloud container starts with no `node_modules` (run `npm install` in `Web/`), no Android SDK, and no Swift toolchain. The Swift and Kotlin code can only be compiled by the GitHub workflow.

## 3. About the owner & their preferences (decisions already made)
- Has an **iPhone 13**, uses **Windows** (no Mac), wants everything **free** (no Apple developer fee, no paid server). Installs with Sideloadly. Browser of choice: **Brave**.
- Writes C++ with a personal template (`#define int long long`, fast I/O, `solve()` loop), no autocomplete; wants errors short and plain ("Line 14 · 'ans' isn't declared").
- Problem page must keep **Codeforces' order** (title/limits → statement → Input → Output → Examples → Note) and must not add explanations that hint at the solution. **Tags and rating are hidden by default** (tap-to-reveal chip; shown again once solved).
- Shortcut bar: **stay on a category page until ‹ is tapped**; keys fire on release and never while dragging; the keyboard must stay open (editor keeps focus).
- Stats must match the **CF Analytics Chrome extension** (rated problems only; unsolved = rated, attempted, never OK).
- Streak = at least one Accepted submission per day (phone's time zone).
- Prefers being asked questions as **multiple-choice prompts**.
- Licence: **MIT** (added 2027-01-02, copyright line names the GitHub account `Comp1anBoi`; edit `LICENSE` if a different name is wanted). Skipped on purpose: **stress tester**, **auto-saving accepted solutions to GitHub** (discussed; low value vs. token risk). Offered but not chosen: real screenshots in README, Buy-Me-a-Coffee/Ko-fi/Sponsors links (need the owner's usernames; buttons stay hidden until `Support*.swift`/`FUNDING.yml` are filled in).
- The real Codeforces handle/email of the owner must **not** be put in the repo; screenshots use the demo handle `john_pork`.

## 4. Architecture
```
Web/                  one web codebase used by BOTH phones (built with esbuild → Web/dist)
  src/app.js            editor page (CodeMirror 6): themes, error marks, shortcut bar, options. API: window.cf.*
  src/reader.js         problem reader (KaTeX): Codeforces order, reading aids, spoiler chips. API: window.cfReader.*
  src/engine-host.js    compile + run + judge (window.cfEngine); workers: compile.worker.js (Clang), run.worker.js (WASI)
  src/diagnostics.js    clang output → short messages; runtime UB markers → "Integer overflow on ×"
  src/ubhandlers.js     replacement UBSan runtime (WASI sysroot has none) so overflow/index errors report the exact line
  src/themes.js         7 editor themes as CSS variables
  src/shell.js + src/shell/*   Android-only tab shell (Code, Tests, Submissions, Contests, Profile, Settings)
      logic.js            pure logic (sample splitting, failed-test explanation, stats/streaks) — unit-tested in Node
  static/*.html         index (editor), reader, engine, shell pages
CFPhone/              iPhone app (SwiftUI). Swift files mirror the shell modules; Scripts/*.js run on codeforces.com pages
android/              Kotlin shell: MainActivity (WebView + asset loader), Bridge (http, webRun, open, copy, haptic, share, schedule),
                      CfRunner (visible/hidden browser window that runs a script on a Codeforces page), Reminders (alarms)
tools/                icon generators, screenshot generator, shortcut-bar research scripts
docs/                 icon, README screenshots (illustrative, demo data), research results
project.yml           XcodeGen definition of the iPhone project
```
**How the pieces talk**
- *iPhone:* a tiny loopback HTTP server (`LocalServer.swift`) serves `Web/dist`; `WKWebView`s talk to Swift via `window.webkit.messageHandlers.bridge`. Swift reports keyboard height (`cf.setKeyboard(h)`).
- *Android:* `WebViewAssetLoader` serves `https://appassets.androidplatform.net/app/*` from the APK's `assets/web`; pages are iframes of `shell.html`; child pages `postMessage` to the shell; the shell calls `window.AndroidBridge.*`. The WebView resizes with the keyboard (`adjustResize`), so the editor only needs `cf.setKeyboardVisible(bool)`.
- *Codeforces access:* the public API (`/api/...`, rate limit ≈ 1 call / 2 s, retry built in) plus scripts run on real Codeforces pages inside a web view (problem import, login check, failed-test details, registration check). The app never sees or stores the password.
- *Submit / Register:* by default they open the user's chosen external browser (Brave/Chrome/Firefox/Edge deep links, else system default). Submit copies the code first. The app asks "Did you register?" on return and keeps local "Registered" marks. In-app automatic submit exists on iPhone only.

## 5. Feature status
| Feature | iPhone | Android |
|---|---|---|
| Editor, shortcut bar (tap / hold variants / flick up / ⋯ page), themes, error bar + red line marks | ✅ | ✅ |
| On-device C++ (clang-wasm, `-fno-exceptions`, overflow/index checks) | ✅ | ✅ |
| Problem reader (KaTeX, CF order, bold key words, one sentence per line, serif, spoiler hiding) | ✅ | ✅ |
| Import by URL, sample splitting (auto / by lines / merge) | ✅ | ✅ |
| Tests (run one/all, custom tests, AC/WA/TLE/RE) | ✅ | ✅ |
| Submissions (live verdicts) + failed-test details | ✅ | ✅ (details need in-app login) |
| Contests: live/upcoming/past, Register, Registered badge, reminders | ✅ | ✅ |
| Profile: rating graph, streaks, heatmap, CF-Analytics-style stats | ✅ | ✅ |
| Problemset browser (filters) | ✅ | ❌ planned |
| Standings (all/friends/me), friends list, virtual contests, live-contest mode bar | ✅ | ❌ planned |
| Browser choice, template import/edit, settings | ✅ | ✅ |

## 6. Develop & test
```bash
cd Web && npm install && node build.mjs         # builds Web/dist (also copies CFPhone/Scripts → dist/scripts)
node test/logic-test.mjs                        # pure logic (9 tests)
# browser tests need Playwright (Chromium). In the Claude container: NODE_PATH=$(npm root -g)
NODE_PATH=$(npm root -g) node test/keys-test.cjs  <shots-dir>     # shortcut bar, focus, popup, flick (20 checks)
NODE_PATH=$(npm root -g) node test/reader-test.cjs <shots-dir>    # extraction script + reader + CF order
NODE_PATH=$(npm root -g) node test/peek-test.cjs                  # hidden tags/rating chip
NODE_PATH=$(npm root -g) node test/shell-test.cjs <shots-dir>     # Android shell with a mock bridge (23 checks, real compiler)
```
iPhone build (CI only): `cp -R Web/dist CFPhone/web && xcodegen generate && xcodebuild …`. Android build (CI only): copy `Web/dist` to `android/app/src/main/assets/web`, then `gradle :app:assembleRelease` in `android/`.
README screenshots: `tools/screenshots/make.cjs` + `frame.py`. Icons: `tools/make_icon.py` (from a logo), `tools/android_icons.py`.

## 7. Hard-won lessons (don't re-learn these)
- **iOS keyboard closes** if the editor loses focus. The shortcut bar blocks `touchstart/mousedown/click`, uses pointer capture, and re-focuses the editor after every key (`keepFocus`, `barActive` guard).
- A key must never fire on a drag: keys fire on pointer-up only if the finger hasn't moved; flick-up and hold-and-slide are the only intentional movement gestures.
- wasm32 `size_t` is 32-bit, so `-Wshorten-64-to-32` warnings to `size_type` are false alarms and are filtered out.
- The in-app browser must identify as current Mobile Safari (iOS) / Chrome without `; wv` (Android) or Cloudflare/Codeforces may show "browser not supported".
- iOS `callAsyncJavaScript` works for the page scripts; on Android they are pasted as source text (no `eval`/`Function`) so the page CSP can't block them.
- Stats rules copy the CF Analytics extension (read its source): only **rated** problems in charts/unsolved; `OK` = solved; compile errors count as attempts for the unsolved list.
- Codeforces has no submit API; `contest.list` returns every contest (filter client-side); `contest.standings` with `handles=` gives friends/me rows.
- Swift on iOS 16: `Text.foregroundStyle` is not a `Text` (use `.foregroundColor` in `Text + Text`); `UIApplication.open` inside `Task` needs `await` or the sync wrapper `Browser.open`.
- Android `WebResourceResponse` needs the right MIME for `.wasm` (`application/wasm`) — handled in `AppAssetsHandler`.
- The release job deletes and recreates the `latest` release; there can be a few seconds of 404 on the download links during a build.

## 8. Research that drove the shortcut bar
Measured on 871 real contest C++ files (`docs/research/`): by taps saved on the iPhone keyboard the best 12 symbols are `; < ( ) = > + { } [ ] ,` (82% of the benefit; the old bar covered 48%). Charts: `docs/research/symbol-frequency.png`; concept mock-ups A–F: `docs/research/shortcut-bar-concepts.png`; numbers: `docs/research/symbol-stats.json`; scripts in `tools/research/`. Chosen design: **A + swipe variants** (one row of the top keys, hold = popup, flick = first variant, `⋯` = everything else). Other editors studied: Textastic (swipe keys), Acode and Termux (customisable rows / swipe-up popups), Pythonista (swipe-up alternates), Dev Keyboard/CodingKB (replacement keyboards).

## 9. Website & search visibility (SEO)
- **Landing page:** `site/` (generated by `tools/build_site.py` from `docs/` images; single static page with meta description, Open Graph/Twitter tags, canonical URL, JSON-LD `SoftwareApplication` + `FAQPage` that mirrors the visible FAQ, sitemap). Deployed by `.github/workflows/pages.yml`. Intended URL: `https://comp1anboi.github.io/CFmobile/`. Regenerate after changing copy: `python3 -I tools/build_site.py`.
- **Social preview image:** `docs/social-preview.png` (1280×640, from `tools/social_preview.py`). GitHub has no API for it: the owner uploads it in Settings → General → Social preview.
- **Owner-only steps (blocked for Claude sessions):** About description/topics/website, social preview upload, enabling Pages (Source: GitHub Actions) and running the *Deploy website* workflow, Google Search Console (add the URL prefix property, submit `.../sitemap.xml`).
- Suggested About text: "Solve Codeforces problems on your phone (Android & iPhone): read statements, write C++ with a shortcut bar, compile & test on-device (Clang WebAssembly), submit, track contests & stats. Free, open source."
- Suggested topics: codeforces, competitive-programming, cpp, android, ios, mobile-app, webassembly, clang, code-editor, kotlin, swift, swiftui, webview, programming-contests, icpc, problem-solving, sideloading, codemirror.
- Ranking mostly depends on backlinks and stars, not meta tags: share in a Codeforces blog post (check their rules on promotion), r/codeforces, r/competitiveprogramming, college CP clubs, a "Show HN", and open PRs adding it to awesome-competitive-programming lists.

## 10. Open items / ideas
- **Verify on real devices** (never run on an Android phone/emulator; iPhone features built against Codeforces' live site that the sandbox couldn't reach): import on a real problem page, failed-test details, registration badge, avatar loading, standings/friends/virtual, live-contest mode, hold-popup feel and the keyboard-stays-open fix, Android first-compile memory (75 MB wasm) and notification permission.
- Android parity: problemset browser, standings/friends/virtual, live-contest mode.
- Owner's choices still open: real screenshots (demo handle), support links (Buy Me a Coffee / Ko-fi / GitHub Sponsors usernames → `CFPhone/SupportConfig.swift`, `.github/FUNDING.yml`, `Web/src/shell/settings.js`).
- Ideas discussed, not built: first-run guide, iPad/landscape split view, editor search & replace + coding fonts, stress tester, Files/iCloud backup of solutions, widgets (free-signing limits), other judges (AtCoder next), rating predictor.
- The old duplicate checkout `cf_phone/` in the Claude container is stale; `cfmobile/` is the current clone.
