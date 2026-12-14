# Performance of zmk-gui.vercel.app

This file records how fast the site was on 15 December 2026, what was
slow, and what was fixed. The raw numbers are in
[`perf/results/2026-12-15/`](perf/results/2026-12-15/). How the tests
were run is in [`perf/README.md`](perf/README.md).

Two versions were measured:

- **Before:** the version live on the site that day (commit `42df4c7`).
- **After:** the same site with the fixes in commits `63aec6e` to
  `89fbbc4`. These were measured on a local copy, not on the live site,
  because the fixes were not live yet.

A PageSpeed run done at the same time gave almost the same numbers
(Desktop score 100, first paint 0.2 s, largest paint 0.5 s).

All tests ran on one laptop (AMD Ryzen 7 8845H, NixOS) with headless
Chrome 158. The site was served from Vercel's Hong Kong edge. Times will
be different on other machines and networks. The sizes, request counts,
and before/after differences are the useful part.

## The short version

Loading the start page (`#/`) with a cold cache:

| | Before (live) | After (local) |
| --- | ---: | ---: |
| Data downloaded | 840,135 bytes | 221,400 bytes (−74%) |
| Requests | 19 | 5 |
| Main JavaScript file | 208,439 bytes | 123,412 bytes |
| First paint (typical) | 200 ms | 152 ms |
| Longest task on load (typical) | 55–59 ms | 0 ms |
| Page elements | 185 | 87 |

## What was slow, and the fixes

1. **Sponsor logos loaded before the page even showed.**
   The About box was always present in the page, even when closed.
   Browsers still download the images inside it. Those 14 logos were
   533,312 bytes — more than the JavaScript. *Fix:* the About box now
   only loads its images when it is opened. Opening it the first time
   takes about 105 ms instead of 24–30 ms, because the images load
   then. Later opens take 31–34 ms.

2. **One big JavaScript file, most of it not needed at first.**
   The start screen does not use the editor, the key tester, or the
   pop-up boxes. Lighthouse said 130 KiB of the JavaScript was unused
   there. *Fix:* those parts now load only when needed. The first
   JavaScript file went from 733,914 bytes (202,328 compressed) to
   425,800 bytes (123,112 compressed). The total amount of JavaScript
   is about the same — it is just downloaded later, when it is needed.

3. **Nothing was cached for long.**
   Every file, even ones whose names change on every build, told the
   browser to check again on every visit. That meant 19 extra requests
   on each return visit. *Fix:* files with build-stamped names now say
   “cache for one year”. The font file was moved so it gets a stamped
   name too and is cached the same way. Checked locally: a repeat
   visit went from 221,400 bytes to 1,534 bytes. This takes effect
   when the fixed version is deployed.

4. **The page had no short description** for search engines.
   *Fix:* one was added.

5. **The font setting** caused a small delay that Lighthouse flagged
   (about 40 ms). *Fix:* changed to `font-display: optional`. The font
   still loads and is used.

Not fixed: the sponsor logos are much bigger than they need to be at
the size shown (the largest is 139 kB for a 64-pixel-tall image). The
font is a full 88.5 kB file and could be made smaller. The editor part
of the app (275 kB) can only be tested with a real keyboard, which was
not available.

## Live numbers (before)

Times from the browser. “Cold” means an empty browser cache each time.
Each run waited 2 seconds before the numbers were read, so late paints
were included. Terms: TTFB = time to first byte, FCP = first paint,
LCP = largest paint.

| Test | TTFB | FCP | LCP | Finished loading | Downloaded | Requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop, cold (15 runs, typical / slower end*) | 169/172 ms | 440/504 | 536/592 | 396/446 | 840,135 B | 19 |
| Desktop, computer slowed 4× (5 runs) | 167 ms | 716 ms | 800 ms | 595 ms | 840,135 B | 19 |
| Repeat visits (5 runs, typical) | 58 ms | 168 ms | 224 ms | 141 ms | 5,700 B* | 19 |
| Phone screen, cold (5 runs) | 168 ms | 456 ms | 560 ms | 417 ms | 840,135 B | 19 |

\* The first repeat run is a full load. The rest only check with the
server, so they download almost nothing — but still make 19 requests.
For the cold row, the second number in each pair is the slow end: 9 of
10 runs were faster than it.

The page did not shift around while loading (CLS 0 in all tests; the
worst single run was 0.0028). The largest painted element was the
text describing the USB connection option. Memory used by the page's
JavaScript was about 4 MB. Slow tasks (over 50 ms) added up to 59 ms
on a normal load and 306 ms with a 4× slower computer.

File sizes over the network (6 tries each, from Vercel's cache):

| File | Usual size | Compressed (gzip) | Compressed (brotli) | Time |
| --- | ---: | ---: | ---: | ---: |
| `/` (the page) | 471 B | 471 B | 471 B | 174 ms |
| JavaScript | 733,914 B | 204,538 B | 208,139 B | 297 ms |
| Stylesheet | 36,898 B | 7,396 B | 7,801 B | 177 ms |
| Font | 88,540 B | 88,540 B | 88,540 B | 234 ms |
| Logo (svg) | 843 B | 843 B | 843 B | 175 ms |

Every file was served with “check again on every visit” (see fix 3).

Lighthouse scores (3 runs each, typical values). The phone score is
simulated — a slow network and a slow processor on paper, not a real
phone.

| Test | Score | First paint | Largest paint | Ready to use | Blocked time | Layout shift | Total size |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop | 100 | 0.28 s | 0.56 s | 0.56 s | 0 ms | 0.002 | 819 KiB |
| Phone (simulated) | 97 | 0.94 s | 2.59 s | 2.59 s | 55 ms | 0 | 819 KiB |

Clicks and keys, before the fixes:

- Changing the theme: the new colours painted in about 13 ms.
- Opening the About box: 108 ms the first time, then 24–30 ms.
  Closing it: 5–9 ms. Opening the License box: 35–52 ms.
- Moving between the start page and the key tester: 24–29 ms.
- Pressing a key in the key tester: the page updated in 1.5–3.7 ms.
  The very first press took 78 ms because it also starts the click
  sound. The screen painted within 9.5 ms.

Building the site (`npm run build`, 3 tries) took 6.0–6.8 seconds.
The finished site was 1,934,637 bytes in 30 files. Twenty-five of
those files are sponsor images, together 1,073,971 bytes.

## Numbers after the fixes (local copy)

Same tests, run against the fixed build on this machine:

| Test | First paint | Largest paint | Finished loading | Downloaded | Requests | Slow tasks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop, cold (15 runs) | 152 ms | 152 ms | 106 ms | 221,400 B | 5 | 0 ms |
| Desktop, computer slowed 4× (5 runs) | 388 ms | 388 ms | 260 ms | 221,400 B | 5 | 189 ms |
| Phone screen, cold (5 runs) | 144 ms | 144 ms | 109 ms | 221,400 B | 5 | 0 ms |

No layout shift in any test. At load there is no pop-up box in the
page and only one image: the logo. Clicks behave the same as before,
except the About box (105 ms first open) and the key tester (61 ms
first visit), which now load their extra code on first use.

Build sizes after the fixes: main JavaScript 425,800 bytes
(123,112 compressed), editor 274,984 (68,805), key tester 24,150
(7,955), About box 9,761 (5,668), License box 1,612 (886), stylesheet
36,914 (7,314). Whole site: 1,937,203 bytes in 34 files. Build time
unchanged: 6.1–6.2 seconds.

## Limits of these tests

- No keyboard was connected. The editor itself — drawing a real
  keyboard, changing bindings, talking to the device — was not
  measured. Only the start page, the key tester, the pop-up boxes,
  and theme changes were.
- Fast, repeated requests from a script tripped Vercel's bot check.
  For about 30 minutes this computer got a “verify your browser”
  page instead of the site. The test script now waits between
  requests. A simple uptime checker using `curl` might hit the same
  check.
- Times are from one laptop and one network route. They will differ
  elsewhere. Lighthouse phone numbers are simulated, not measured on
  a phone.
- Two mistakes in the test script were found and fixed during the
  session. One early version of the “repeat visit” test did not
  actually reload the page, and one early click test included fixed
  waiting times. Numbers from before those fixes are not used here.
- Three commits landed while the tests were running. The live numbers
  above are from re-running the tests after those commits were
  deployed, so they match the code named at the top.

## Raw data and how to repeat the tests

Raw numbers for every table: `perf/results/2026-12-15/`
(`live-before.json`, `live-after-local.json`,
`live-before-local-5runs.json`, `http.json`,
`lighthouse-summary.json`, `bundle-before.json`, `bundle-after.json`).
How to run the tests yourself: [`perf/README.md`](perf/README.md).
