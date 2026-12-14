# Performance record — zmk-gui.vercel.app

Measured 2026-12-15 (local, GMT+7) against the deployed site, then fixed
along the way and re-measured locally. Tooling and methods: [`perf/README.md`](perf/README.md).
Raw data: [`perf/results/2026-12-15/`](perf/results/2026-12-15/).

- **Deployed app measured (“before”)**: commit `42df4c7` (`index-DdlGK8-A.js`).
  A PageSpeed/Lighthouse run supplied alongside matches these numbers
  (Desktop Performance 100, FCP 0.2 s, LCP 0.5 s, CLS 0.003).
- **Fixed candidate (“after”)**: `42df4c7` + the uncommitted fixes in this
  working tree. Not yet deployed; after-numbers are from the identical
  `dist/` served on localhost (gzip, no network RTT), so compare bytes,
  requests, CLS and long tasks directly, and paint times as local deltas.
- Machine: AMD Ryzen 7 8845H laptop, NixOS, Chromium 158.0.8127.107
  (headless). Network path to Vercel edge `hkg1`. One machine/region only.

## Headline (before → after)

| Cold load of `#/` | Before (live) | After (local) |
| --- | ---: | ---: |
| Bytes transferred (wire) | **840,135 B** | **221,400 B** (−74%) |
| Requests | 19 | 5 |
| Entry JS (wire) | 208,439 B (br) | 123,412 B (gzip) |
| Local FCP / LCP (median) | 200 / 212 ms | 152 / 152 ms |
| Long tasks on load (median total) | 55–59 ms | 0 ms (p90 53 ms) |
| DOM nodes | 185 | 87 (modals unmounted, not in DOM) |

## Findings and fixes applied

1. **~534 kB of sponsor logos downloaded before first paint.**
   `AboutModal` was always mounted; its 14 sponsor `<img>`s inside the
   closed `<dialog>` were all fetched eagerly (533,312 B of the 840,135 B
   cold load — larger than the JS). *Fixed:* modal children render only
   while open, imgs are `loading="lazy" decoding="async"`, and the modal
   component itself is code-split and mounted only on open. Trade-off:
   first About open now loads the chunk + images (~105 ms locally vs
   24–30 ms when preloaded; subsequent opens 31–34 ms).
2. **Single 734 kB entry bundle; 65% unused on the connect screen.**
   Lighthouse estimated 130 KiB wasted JS (133,268 of 205,156 B).
   *Fixed:* editor (`Keyboard`, 275 kB), keytest (24 kB), About (9.8 kB)
   and License (1.6 kB) are `React.lazy` chunks. Entry chunk:
   733,914 B / 202,328 B gzip-9 → **425,800 B / 123,112 B gzip-9**.
   Total JS bytes are unchanged (≈+chunk overhead) — they are paid on
   demand instead of on every visit.
3. **No long-lived caching.** Everything, hashed assets included, was
   `Cache-Control: public, max-age=0, must-revalidate` — warm loads paid
   19 revalidation round-trips on every repeat visit (bodies mostly
   answered 304: median warm transfer 5,700 B, FCP still ≈168 ms).
   *Fixed:* `vercel.json` sets `max-age=31536000, immutable` for
   `/assets/*`, and the Inter font moved from `public/` to
   `src/assets/` so it is hashed and covered too. Verified locally with
   the same header rule: warm transfer **221,400 B → 1,534 B** (only the
   unhashed `zmk.svg` revalidates). Takes effect on next deploy.
4. **Missing meta description** (SEO audit fail in the supplied report).
   *Fixed:* added one to `index.html`.
5. **Font `font-display: fallback`** flagged by Lighthouse (~40 ms).
   *Fixed:* `optional` — no late swap; the font still loads and applies
   locally (`document.fonts.check('16px Inter') === true`).

Not fixed (recorded for later): sponsor PNGs are oversized for their
64 px display height (mekibo 139 kB, mechloving 126 kB); the editor chunk
itself (275 kB) is only exercised with a real keyboard, which this bench
cannot do; Inter is a full 88.5 kB woff2 (subsettable).

## Live measurements (before, deployed `42df4c7`)

Browser, fresh context per cold run, 2 s settle (`live-before.json`):

| Scenario | TTFB | FCP | LCP | load | Transfer | Reqs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop cold (n=15, med/p90) | 169/172 ms | 440/504 | 536/592 | 396/446 | 840,135 B | 19 |
| Desktop, CPU 4× throttle (n=5) | 167 | 716 | 800 | 595 | 840,135 B | 19 |
| Warm reloads (n=5, med) | 58 | 168 | 224 | 141 | 5,700 B¹ | 19 |
| Mobile viewport cold (n=5) | 168 | 456 | 560 | 417 | 840,135 B | 19 |

¹ First of the five is the initial load (840,135 B); reloads revalidate.

CLS ≤ 0.0028 in every scenario (median 0); LCP element is the USB
transport description text. JS heap after load ≈ 4.0 MB median
(`performance.memory`, Chromium-approximate). Long-task total: 59 ms
median cold, 306 ms at CPU 4×.

HTTP (`http.json`, 6 runs/encoding, warm edge cache; header time ≈ total
time since bodies are edge-cached):

| Asset | Raw | gzip (wire) | br (wire) | Total median |
| --- | ---: | ---: | ---: | ---: |
| `/` | 471 B | 471 B | 471 B | 174 ms |
| `index-DdlGK8-A.js` | 733,914 B | 204,538 B | 208,139 B | 297 ms |
| `index-y9kyISR8.css` | 36,898 B | 7,396 B | 7,801 B | 177 ms |
| `Inter.woff2` | 88,540 B | 88,540 B | 88,540 B | 234 ms |
| `zmk.svg` | 843 B | 843 B | 843 B | 175 ms |

All responses: `x-vercel-cache: HIT`, `Cache-Control: public, max-age=0,
must-revalidate` (see finding 3).

Lighthouse 13.8.0, Performance category only, 3 runs each
(`lighthouse-summary.json`, medians):

| Mode | Score | FCP | LCP | Speed Index | TTI | TBT | CLS | Byte weight |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop preset | 100 | 0.28 s | 0.56 s | 0.49 s | 0.56 s | 0 ms | 0.002 | 819 KiB |
| Mobile (simulated Slow-4G + 4× CPU) | 97 (96–97) | 0.94 s | 2.59 s | 1.10 s | 2.59 s | 55 ms | 0 | 819 KiB |

Interactions (in-page dispatch → applied/DOM mutation/paint, `live-before.json`):

- Theme switch → paint: ~13–14 ms (first switch 4.3 ms).
- About modal open: 108 ms first, then 24–30 ms; close 5–9 ms.
  License open: 35–52 ms.
- `#/` ↔ `#/keytest` navigation: 24–29 ms (11–19 ms back).
- Key press (keytest) → DOM mutation: 1.5–3.7 ms; first press 78 ms
  (creates the WebAudio click context); → paint ≤ 9.5 ms.

Build (`bundle-before.json`, 3× `npm run build`): wall 6.0–6.8 s
(vite 3.0–3.5 s), dist 1,934,637 B raw / 1,300,314 B gzip-9, 30 files,
of which 25 sponsor/promo images = 1,073,971 B.

## After-fix measurements (local candidate, `live-after-local.json`)

Same harness, localhost static server (gzip; `Cache-Control` as in
finding 3 only for the separate warm test):

| Scenario | FCP | LCP | load | Transfer | Reqs | Long tasks (med) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop cold (n=15) | 152 ms | 152 ms | 106 ms | 221,400 B | 5 | 0 ms |
| Desktop, CPU 4× (n=5) | 388 | 388 | 260 | 221,400 B | 5 | 189 ms |
| Mobile viewport cold (n=5) | 144 | 144 | 109 | 221,400 B | 5 | 0 ms |

CLS 0 throughout; no `<dialog>` mounted and exactly 1 image (the logo)
at load. Interactions unchanged except first About open (105 ms, chunk +
images) and keytest first navigation (61 ms first, then 18–31 ms) —
the expected lazy-loading trade-off. Key press → mutation 1.3–3.8 ms
(first press 73 ms, audio init).

Bundle after (`bundle-after.json`): entry 425,800 B (gzip-9 123,112 B) +
Keyboard 274,984 B (68,805) + KeyTestPage 24,150 B (7,955) + AboutModal
9,761 B (5,668) + LicenseNoticeModal 1,612 B (886); CSS 36,914 B
(7,314); dist 1,937,203 B / 1,304,506 B gzip-9, 34 files. Build wall
6.1–6.2 s (vite ≈3.1 s) — unchanged.

## Caveats

- No keyboard attached: the editor screen itself (real layout render,
  binding edits, RPC) is **not** measured — only connect screen, keytest,
  modals, theming. Unsupported-browser path also unmeasured.
- Rapid non-browser HTTP probing tripped Vercel's bot checkpoint
  (403 + `retry-after` for ~30 min from this IP). The HTTP bench now
  delays and backs off; a `curl`-based uptime check from a datacenter IP
  may hit the same checkpoint.
- Absolute ms values are this laptop + this edge region (`hkg1`) only.
  Lighthouse mobile numbers are simulated throttling, not a real phone.
- Two methodology bugs were caught and fixed during the session: same-URL
  `goto()` does not reload (warm runs now use `page.reload()`), and the
  first interaction timers included fixed sleeps. Earlier preliminary
  numbers from before those fixes are not used above.
- Commits `334dc19`/`aa92d5d`/`42df4c7` landed mid-session while the
  deployed bundle was still `d48438e`; live re-measurement above uses
  the redeployed `42df4c7` bundle, and the −85 B logging removal is
  already included in both before/after JS sizes.

## Reproduce

See [`perf/README.md`](perf/README.md). Raw JSON for every table above is
in `perf/results/2026-12-15/` (`live-before.json`, `live-after-local.json`,
`live-before-local-5runs.json`, `http.json`, `lighthouse-summary.json`,
`bundle-before.json`, `bundle-after.json`).
