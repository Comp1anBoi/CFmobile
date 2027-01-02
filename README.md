<div align="center">

<img src="docs/icon.png" width="112" alt="CF Mobile — Codeforces app for Android and iPhone">

# CF Mobile

**A free Codeforces app for Android and iPhone — solve Codeforces problems entirely on your phone.**
Read the statement, write C++ in a real editor, compile and test it on-device, and submit — no laptop, no browser tabs, no paid account. Built for competitive programming on mobile.

[![Download APK for Android](https://img.shields.io/badge/Android-Download%20CFMobile.apk-3ddc84?style=for-the-badge&logo=android&logoColor=white)](../../releases/latest/download/CFMobile.apk)
[![Download IPA for iPhone](https://img.shields.io/badge/iPhone-Download%20CFMobile.ipa-0a84ff?style=for-the-badge&logo=apple&logoColor=white)](../../releases/latest/download/CFMobile.ipa)

[![GitHub stars](https://img.shields.io/github/stars/Comp1anBoi/CFmobile?style=for-the-badge&logo=github&label=Star)](https://github.com/Comp1anBoi/CFmobile)

[Install on Android](#install-on-android) · [Install on iPhone](#install-on-your-iphone) · [Features](#what-it-does) · [FAQ](#faq)

</div>

<table>
<tr>
<td align="center"><img src="docs/screenshots/problem.png" width="190"><br><sub><b>Read the problem</b><br>math, examples, copy buttons</sub></td>
<td align="center"><img src="docs/screenshots/code.png" width="190"><br><sub><b>Write C++</b><br>one-line errors, red line mark</sub></td>
<td align="center"><img src="docs/screenshots/tests.png" width="190"><br><sub><b>Test each case</b><br>samples split per case</sub></td>
<td align="center"><img src="docs/screenshots/detail.png" width="190"><br><sub><b>See what failed</b><br>exact test, no browser</sub></td>
</tr>
<tr>
<td align="center"><img src="docs/screenshots/problemset.png" width="190"><br><sub><b>Browse problems</b><br>rating, tags, solved</sub></td>
<td align="center"><img src="docs/screenshots/contests.png" width="190"><br><sub><b>Contests</b><br>register, reminders</sub></td>
<td align="center"><img src="docs/screenshots/subs.png" width="190"><br><sub><b>Live verdicts</b><br>updates while judging</sub></td>
<td align="center"><img src="docs/screenshots/settings.png" width="190"><br><sub><b>Make it yours</b><br>themes, typing aids, template</sub></td>
</tr>
</table>

<sub>Screenshots are illustrative renderings with demo data (demo user <code>john_pork</code>, made-up problems), not a real account.</sub>

---

## What it does

| | |
|---|---|
| 📖 **Read problems in the app** | Statements render with proper math, in the same order as Codeforces, with examples and a copy button. Switch between **Problem** and **Code** with one tap. Optional reading aids: bold key words, one sentence per line, serif font, text size. |
| 🙈 **Spoiler-free** | Problem tags and rating are hidden by default (a "tap to reveal" chip is there if you're stuck) and show again once you've solved the problem. |
| ⌨️ **A real C++ editor** | VS Code-style themes (Dark Modern, Dark+, Light Modern, One Dark, Dracula, Monokai, GitHub Dark), line numbers, auto-indent, a shortcut bar above the keyboard with the 10 symbols that save the most taps (chosen by measuring real contest code): tap for the symbol, hold or flick up for variants like `==`, `<<`, `+=`; `⋯` opens the rest, I/O and loop snippets and edit actions. It never types while you drag. No autocomplete — you write the code. |
| ⚙️ **Compiles on your phone** | Clang 22 (C++23/20/17/14) runs on-device through WebAssembly. Works offline. No server, no cost. |
| 🔴 **Errors you can actually read** | One short sentence and a red mark on the exact line — *"Line 9 · Integer overflow on × (use long long)"* — instead of a wall of compiler output. Catches overflow and out-of-bounds while testing. |
| ✅ **Tests** | Samples load automatically. Multi-case samples (`t` test cases) are split into one test per case. Add your own tests, run one or all, see AC / WA / TLE / RE with a diff. |
| 🚀 **Submit** | From the Tests tab, either let the app do it, or copy your code and open Codeforces in your own browser (Safari, Brave…), where your saved passwords work. |
| 📊 **Submissions** | Live verdicts. Tap a failed one to see **which test failed, the input, the expected answer and yours**, and why they differ. |
| 🗂 **Problemset browser** | Search and filter by rating, tags and solved/unsolved, just like on the site. |
| 📈 **Profile & stats** | Your rating graph, **daily streak**, a yearly activity heatmap, and CF Analytics-style charts: solved by rating, tag and problem letter, verdicts, languages, and problems you tried but haven't solved. |
| 🏆 **Contests** | Live, upcoming and past contests; one-tap register with a **Registered ✓** badge; reminders 24 h and 15 min before; live-contest problem list. |
| 🏁 **Standings, friends, virtual contests** | Standings with All / Friends / Me views (live-updating), a friends list with ratings, and timed **virtual contests** run inside the app. |
| 📝 **Your template** | Import a `.cpp`/`.txt` file or edit it in the app; it opens with every new problem. |

> **Not affiliated with Codeforces.** This is an unofficial, community project.

---

## Install on Android

Android installs apps from a file directly, with no extra tools and no account.

1. **[⬇️ Download CFMobile.apk](../../releases/latest/download/CFMobile.apk)** (about 30 MB) — direct link to share: `https://github.com/Comp1anBoi/CFmobile/releases/latest/download/CFMobile.apk`
2. Open the downloaded file. If Android asks, allow your browser (or Files) to **install unknown apps**, then tap **Install**.
3. If *Play Protect* says it doesn't recognise the app, tap **More details → Install anyway**. That warning appears for every app that isn't from the Play Store.
4. Open **CF Mobile**, and in **Profile → ⚙︎** set your Codeforces handle.

**Updating:** download the new APK and install it over the old one; your saved problems and settings are kept. If Android says the app can't be installed over the old one, uninstall the old version first. Needs **Android 7.0 or newer**.

**What's on Android today:** the editor with the shortcut bar, the problem reader, on-device C++ compiling, tests (split sample cases, custom tests), problem import, submitting through your own browser, live verdicts and failed-test details, contests with reminders and the Registered badge, and your profile with streaks, heatmap and statistics. The iPhone version also has the problemset browser, standings, friends, virtual contests and live-contest mode, which are coming to Android.

---

## Install on your iPhone

The app isn't on the App Store. You install the `.ipa` file yourself using a free tool that signs it with **your own Apple ID** (no paid developer account needed).

### 1. Download the app

**[⬇️ Download CFMobile.ipa](../../releases/latest/download/CFMobile.ipa)** (about 27 MB)

Direct link to share: `https://github.com/Comp1anBoi/CFmobile/releases/latest/download/CFMobile.ipa`

It's rebuilt automatically from the source in this repository; the release page shows which commit it came from.

### 2. Install it with Sideloadly (easiest)

Works on **Windows and Mac**.

1. Install **iTunes** from [apple.com](https://www.apple.com/itunes/) (Windows only — *not* the Microsoft Store version).
2. Download and install **[Sideloadly](https://sideloadly.io)**.
3. Plug in your iPhone, unlock it and tap **Trust**.
4. Open Sideloadly, drag **CFMobile.ipa** onto it, enter your **Apple ID**, press **Start**, and enter your password / 2FA code when asked.
5. On the iPhone: **Settings → General → VPN & Device Management** → tap your Apple ID → **Trust**.
6. **Settings → Privacy & Security → Developer Mode** → turn on (the phone restarts).
7. Open **CF Mobile**.

### Keeping it working (free Apple ID)

Apps signed with a free Apple ID **expire after 7 days**. When that happens the icon stays but the app won't open. Re-run Sideloadly with the same IPA and it works again; your saved problems and settings should be kept.

To avoid doing this by hand, use **[AltStore](https://altstore.io)** instead of Sideloadly. Keep AltServer running on your PC/Mac (same Wi-Fi as the phone) and it refreshes the app automatically in the background.

> A free Apple ID allows 3 sideloaded apps at once and about 10 new App IDs per week.

**Requirements:** iPhone on **iOS 16 or later**. Developed and tested on an iPhone 13.

---

## Using it

1. **Profile → ⚙︎ → set your handle.** Optionally *Log in to Codeforces (in-app)* so the app can submit, register and show failed-test details for you. You type your password on codeforces.com itself; it's never seen or stored by this app. Prefer your own browser? Leave it off — Register and Submit can open Safari / Brave instead.
2. **Code tab → list icon.** Paste a problem link (e.g. `https://codeforces.com/contest/1900/problem/A`) or tap **Browse problemset**.
3. Read the statement, tap **Code**, and write your solution.
4. Tap the **hammer** to check for errors, or the **▶** button to run all tests.
5. In the **Tests** tab press **Submit** and choose how.
6. Watch the verdict in **Submissions**.

**Template:** *Settings → Template*. Import a file, or edit `template.cpp` in the Files app under *On My iPhone → CF Mobile*.

**Typing tip:** turn off Smart Punctuation, Auto-Correction and Predictive Text in *iOS Settings → General → Keyboard*, and hold the space bar to move the cursor like a trackpad.

---

## FAQ

**Android: why does it say "unknown app" / Play Protect warning?**
The app isn't published on the Play Store, so Android treats it like any app you install from a file. The code is open source here, and the APK is built by GitHub from this repository.

**Does it need internet?**
Only for Codeforces features (importing, submitting, contests, submissions). Editing, compiling and running tests work offline.

**Why does the first compile take a few seconds?**
It loads a ~100 MB compiler. After that it's about a second or two.

**Will my solution behave exactly like on Codeforces?**
Almost always, but not identically. The phone compiler is 32-bit WebAssembly, so:
- `try` / `catch` / `throw` (C++ exceptions) are **not supported**.
- Programs run slower than on Codeforces, so a TLE on the phone doesn't prove a TLE there.
- The overflow/index checks are a debugging aid that you can turn off in Settings.

**Submit or Register stopped working.**
They drive the real codeforces.com site, so a layout change can break the auto-fill. The page stays visible so you can finish by hand. Please [open an issue](../../issues).

**Is it safe? Does it collect anything?**
No analytics, no accounts, no servers of mine. Your code, problems and settings stay on your phone. Codeforces data is fetched directly from codeforces.com.

**Why isn't it on the App Store?**
Publishing needs a paid developer account, and an app that automates a third-party website may not pass review. Sideloading keeps it free for everyone.

---

## Build it yourself

You don't need a Mac. GitHub builds the app on its own macOS machines.

1. **Fork** this repository.
2. In your fork, open **Actions**, enable workflows, and run **Build apps (iPhone IPA + Android APK)** (or push any commit).
3. When it finishes, your fork's **Releases** page has both the `.apk` and the `.ipa`.

*Android signing (optional):* without setup the APK is signed with a temporary key, which is fine to try but can't be updated in place. To get updatable builds, add four repository secrets: `ANDROID_KEYSTORE_BASE64` (your `.jks` file, base64-encoded), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.

Android locally: `cd Web && npm install && node build.mjs`, copy `Web/dist` to `android/app/src/main/assets/web`, then `gradle :app:assembleRelease` in `android/` (JDK 17 + Android SDK).

iPhone locally (Mac with Xcode): `cd Web && npm install && node build.mjs && cp -R dist ../CFPhone/web`, then `brew install xcodegen && xcodegen generate` and open `CFPhone.xcodeproj`.

### How it's put together

- `CFPhone/` — the SwiftUI iPhone app (tabs, Codeforces API, login/submit flows, notifications, a tiny loopback web server).
- `android/` — the Android app: a small Kotlin shell (WebView, Codeforces bridge, reminders) around the same web pages. Its tabs live in `Web/src/shell/`.
- `Web/` — the editor (CodeMirror 6), the problem reader (KaTeX), the compiler glue and the Android tab shell. Runs inside web views on both phones.
- Clang/LLD for WebAssembly comes from the [`@yowasp/clang`](https://github.com/YoWASP/clang) package.
- Runtime overflow/bounds checks are small custom handlers (`Web/src/ubhandlers.js`) since the WASI sysroot has no sanitizer runtime.
- `Web/src/diagnostics.js` turns compiler output into the short messages.

Contributions are welcome — especially fixes for Codeforces page changes, new themes, and support for other judges. Maintainers and contributors: read [`CONTEXT.md`](CONTEXT.md) first (architecture, decisions, lessons, open items).

## Support the project

CF Mobile is free and open source. If it helps you:

- ⭐ **[Star the repo](https://github.com/Comp1anBoi/CFmobile)** — the easiest way to help others find it.
- 📣 Share it with a friend or your CP club: `https://github.com/Comp1anBoi/CFmobile/releases/latest/download/CFMobile.ipa`
- 🐛 [Report a bug or suggest a feature](../../issues).

---

## Licence

CF Mobile is released under the [MIT licence](LICENSE). The bundled open-source parts keep their own licences (see Credits).

## Credits

LLVM/Clang (Apache-2.0 with LLVM exception) via YoWASP · [CodeMirror](https://codemirror.net) (MIT) · [KaTeX](https://katex.org) (MIT) · [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) (MIT/Apache-2.0).
"Codeforces" is a trademark of its owners; this project is not endorsed by them.
