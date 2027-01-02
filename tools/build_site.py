"""Generates site/index.html (the GitHub Pages landing page) + sitemap + light-weight images.
The visible FAQ and the JSON-LD structured data come from the same list so they always match.
Usage: python3 -I tools/build_site.py"""
import json, os, html
from datetime import date
from PIL import Image

BASE = "https://comp1anboi.github.io/CFmobile/"
REPO = "https://github.com/Comp1anBoi/CFmobile"
APK = REPO + "/releases/latest/download/CFMobile.apk"
IPA = REPO + "/releases/latest/download/CFMobile.ipa"
TITLE = "CF Mobile — Codeforces app for Android & iPhone (free, open source)"
DESC = ("Solve Codeforces problems on your phone: read statements, write C++ with a shortcut bar, compile and test on-device "
        "(Clang WebAssembly), submit, and track contests, streaks and stats. Free APK for Android and IPA for iPhone.")

FAQ = [
    ("Is there a Codeforces app for Android and iPhone?",
     "Codeforces does not publish an official mobile app. CF Mobile is an unofficial, free and open-source app for Android and iPhone that lets you read problems, code in C++, test and submit from your phone."),
    ("Can I compile and run C++ on my phone?",
     "Yes. The app bundles Clang compiled to WebAssembly, so C++ (C++23, 20, 17 or 14) compiles and runs on the phone itself, offline, with no server. C++ exceptions are not supported, and programs run slower than on Codeforces, so confirm time limits there."),
    ("Can I submit solutions from my phone?",
     "Yes. Submit copies your code and opens Codeforces in your own browser (Brave, Chrome, Firefox, Edge or the system default) where your saved password works. The iPhone app can also fill in and send the form inside the app."),
    ("Is CF Mobile free?",
     "Yes. It is free and open source under the MIT licence, with no ads and no account. You can build your own copy from the GitHub repository."),
    ("How do I install it on an iPhone without a Mac?",
     "Download the unsigned IPA and sideload it with Sideloadly or AltStore from Windows or Mac, using a free Apple ID. Apps signed with a free Apple ID expire after 7 days and must be refreshed; AltStore can do that automatically."),
    ("Is it safe to log in to Codeforces with it?",
     "Logging in is optional. Your password is typed on codeforces.com itself inside the app window and is never seen or stored by the app. You can skip it and use your own browser for Submit and Register instead."),
    ("Is CF Mobile official or affiliated with Codeforces?",
     "No. It is an independent community project and is not endorsed by Codeforces."),
]
FEATURES = [
    ("Read problems properly", "Statements with real math, in the same order as Codeforces, with bold key words, one sentence per line and a serif option. Tags and rating stay hidden until you want them."),
    ("A real C++ editor", "VS Code-style themes, line numbers, and a shortcut bar with the symbols that save the most taps (measured on real contest code). Tap, hold or flick for variants like <code>==</code> and <code>&lt;&lt;</code>."),
    ("Compile and test on the phone", "Clang in WebAssembly, offline. Samples load automatically, multi-case samples are split, and errors read like “Line 9 · Integer overflow on ×”, with the exact line marked red."),
    ("Submissions and failed tests", "Live verdicts, and a plain explanation of which test failed and how your output differed."),
    ("Contests and reminders", "Live, upcoming and past contests, a Registered badge, and reminders 24 hours and 15 minutes before."),
    ("Streaks and statistics", "Rating graph, daily streak, yearly heatmap and charts that match the CF Analytics browser extension."),
]
SHOTS = [("problem", "Reading a Codeforces problem on a phone"), ("code", "C++ editor with the shortcut bar and a red error mark"), ("tests", "Running sample tests with AC and WA results"),
         ("detail", "Explanation of which test failed"), ("contests", "Live and upcoming Codeforces contests"), ("subs", "Live submission verdicts"), ("problemset", "Problemset browser with filters")]

os.makedirs("site/assets", exist_ok=True)
for name, _ in SHOTS:                       # light-weight copies for fast loading
    im = Image.open(f"docs/screenshots/{name}.png").convert("RGBA")
    im.resize((390, 844), Image.LANCZOS).save(f"site/assets/{name}.png", optimize=True)
Image.open("docs/icon.png").convert("RGBA").resize((192, 192), Image.LANCZOS).save("site/assets/icon.png", optimize=True)

ld = [
    {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "CF Mobile", "alternateName": "CFmobile",
     "description": DESC, "applicationCategory": "DeveloperApplication", "operatingSystem": "Android 7.0+, iOS 16+",
     "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "downloadUrl": [APK, IPA], "url": BASE,
     "image": BASE + "assets/og-image.png", "license": REPO + "/blob/main/LICENSE", "codeRepository": REPO,
     "screenshot": [BASE + f"assets/{n}.png" for n, _ in SHOTS[:3]]},
    {"@context": "https://schema.org", "@type": "FAQPage",
     "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]},
]

e = html.escape
page = f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(TITLE)}</title>
<meta name="description" content="{e(DESC)}">
<link rel="canonical" href="{BASE}">
<meta name="theme-color" content="#0e1116">
<meta name="google-site-verification" content="7m4-RaU2cMp4yqDJxZVYlA9N05b6ed9bJJll5h-Hnyc" />
<meta property="og:type" content="website"><meta property="og:site_name" content="CF Mobile">
<meta property="og:title" content="{e(TITLE)}"><meta property="og:description" content="{e(DESC)}">
<meta property="og:url" content="{BASE}"><meta property="og:image" content="{BASE}assets/og-image.png">
<meta property="og:image:width" content="1280"><meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{e(TITLE)}">
<meta name="twitter:description" content="{e(DESC)}"><meta name="twitter:image" content="{BASE}assets/og-image.png">
<link rel="icon" href="assets/icon.png" type="image/png"><link rel="apple-touch-icon" href="assets/icon.png">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>
:root{{--bg:#0e1116;--card:#161b22;--line:#262d38;--fg:#e6e9ef;--dim:#9aa4b2;--teal:#3ddcc4;--blue:#0a84ff;--green:#3ddc84}}
*{{box-sizing:border-box}}html{{scroll-behavior:smooth}}
body{{margin:0;background:var(--bg);color:var(--fg);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}}
a{{color:var(--teal)}}img{{max-width:100%;height:auto}}
.wrap{{max-width:1040px;margin:0 auto;padding:0 20px}}
header.top{{display:flex;align-items:center;justify-content:space-between;padding:16px 0}}
header.top b{{display:flex;align-items:center;gap:10px;font-size:18px}}header.top img{{width:34px;height:34px;border-radius:8px}}
nav a{{color:var(--dim);text-decoration:none;margin-left:18px;font-size:15px}}nav a:hover{{color:var(--fg)}}
.hero{{display:grid;grid-template-columns:1.1fr .9fr;gap:32px;align-items:center;padding:28px 0 56px}}
h1{{font-size:clamp(32px,5vw,52px);line-height:1.12;margin:0 0 14px;letter-spacing:-.02em}}
.lead{{color:var(--dim);font-size:19px;margin:0 0 24px}}
.btns{{display:flex;flex-wrap:wrap;gap:12px}}
.btn{{display:inline-block;padding:14px 22px;border-radius:12px;font-weight:700;text-decoration:none;color:#06140f;background:var(--green)}}
.btn.ios{{background:var(--blue);color:#fff}}.btn.ghost{{background:transparent;border:1px solid var(--line);color:var(--fg)}}
.small{{color:var(--dim);font-size:14px;margin-top:12px}}
.hero img{{border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.5)}}
section{{padding:40px 0;border-top:1px solid var(--line)}}h2{{font-size:28px;margin:0 0 18px}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px}}
.card{{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}}.card h3{{margin:0 0 6px;font-size:18px}}.card p{{margin:0;color:var(--dim);font-size:15.5px}}
.shots{{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px}}
.shots img{{width:220px;flex:none;border-radius:20px;scroll-snap-align:start}}
ol{{padding-left:22px}}li{{margin:8px 0}}
details{{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin:10px 0}}summary{{cursor:pointer;font-weight:600}}details p{{color:var(--dim);margin:10px 0 0}}
footer{{padding:32px 0 56px;color:var(--dim);font-size:14px;border-top:1px solid var(--line)}}
code{{background:#1d2430;padding:1px 6px;border-radius:5px;font-size:.9em}}
@media(max-width:800px){{.hero{{grid-template-columns:1fr}}.hero img{{max-width:300px;margin:0 auto}}nav{{display:none}}}}
</style></head>
<body>
<div class="wrap">
<header class="top"><b><img src="assets/icon.png" alt="" width="34" height="34"> CF Mobile</b>
<nav aria-label="Sections"><a href="#features">Features</a><a href="#install">Install</a><a href="#faq">FAQ</a><a href="{REPO}">GitHub</a></nav></header>

<main>
<div class="hero">
<div>
<h1>Solve Codeforces problems on your phone</h1>
<p class="lead">CF Mobile is a free, open-source Codeforces app for <b>Android</b> and <b>iPhone</b>. Read the statement, write C++, compile and test on the phone itself, then submit — no laptop needed.</p>
<div class="btns"><a class="btn" href="{APK}">Download for Android (.apk)</a><a class="btn ios" href="{IPA}">Download for iPhone (.ipa)</a><a class="btn ghost" href="{REPO}">View on GitHub</a></div>
<p class="small">Free, MIT-licensed, no account. Unofficial — not affiliated with Codeforces. iPhone needs sideloading (see below).</p>
</div>
<img src="assets/code.png" alt="CF Mobile C++ editor on a phone with a shortcut bar above the keyboard and a red error mark" width="390" height="844" fetchpriority="high">
</div>

<section id="features"><h2>What you can do</h2><div class="grid">
{''.join(f'<div class="card"><h3>{e(t)}</h3><p>{d}</p></div>' for t, d in FEATURES)}
</div></section>

<section id="screens"><h2>Screenshots</h2><div class="shots">
{''.join(f'<img src="assets/{n}.png" alt="{e(a)}" width="390" height="844" loading="lazy">' for n, a in SHOTS)}
</div><p class="small">Illustrative screenshots with demo data.</p></section>

<section id="how"><h2>How it works</h2>
<p>The C++ compiler is <b>Clang compiled to WebAssembly</b>, running inside the app, so compiling and running tests works offline and needs no server. Problems, submissions and contests come from the public Codeforces API and the Codeforces website itself. Your password is never stored by the app.</p></section>

<section id="install"><h2>Install</h2>
<h3>Android</h3>
<ol><li><a href="{APK}">Download <code>CFMobile.apk</code></a> (about 30 MB).</li><li>Open it and allow installing from this source if Android asks. If Play Protect warns that it doesn't recognise the app, choose <em>More details → Install anyway</em>.</li><li>Open CF Mobile and set your Codeforces handle in Profile → settings.</li></ol>
<h3>iPhone (no Mac needed)</h3>
<ol><li><a href="{IPA}">Download <code>CFMobile.ipa</code></a> to your PC or Mac.</li><li>Install it with <a href="https://sideloadly.io">Sideloadly</a> or <a href="https://altstore.io">AltStore</a> using a free Apple ID.</li><li>On the iPhone trust your Apple ID (Settings → General → VPN &amp; Device Management) and turn on Developer Mode.</li></ol>
<p class="small">Full instructions, updates and troubleshooting: <a href="{REPO}#readme">README on GitHub</a>.</p></section>

<section id="faq"><h2>Frequently asked questions</h2>
{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in FAQ)}
</section>
</main>

<footer><p>CF Mobile is an independent project and is not endorsed by Codeforces. “Codeforces” is a trademark of its owners.
<a href="{REPO}">Source code</a> · <a href="{REPO}/issues">Report a bug</a> · <a href="{REPO}/blob/main/LICENSE">MIT licence</a></p></footer>
</div></body></html>
"""
open("site/index.html", "w").write(page)
open("site/sitemap.xml", "w").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>{BASE}</loc><lastmod>{date.today().isoformat()}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n')
open("site/.nojekyll", "w").write("")
print("site built:", os.path.getsize("site/index.html") // 1024, "KB index.html")
