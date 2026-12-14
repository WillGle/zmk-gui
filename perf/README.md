# Performance tests

These are test tools only. Nothing here is part of the website in
`dist/`. The tools install their own packages into `perf/node_modules/`
(which is not committed to git).

The results from 15 December 2026 are written up in
[`../PERFORMANCE.md`](../PERFORMANCE.md). The raw numbers are in
`results/2026-12-15/`.

## Setup

```sh
npm --prefix perf install
npx --prefix perf playwright install chromium
```

On NixOS, the Chromium downloaded by Playwright does not work because
it cannot find system libraries. Use the Nix Chromium instead:

```sh
nix-shell -p chromium --run 'CHROME_BIN=$(which chromium) node perf/live-bench.mjs'
```

## Running the tests

```sh
# Browser tests against the live site:
# 15 cold desktop loads, slowed-computer loads, repeat visits,
# phone-screen loads, and click/key timings.
PERF_RUNS=15 PERF_OUT=perf/results/live.json node perf/live-bench.mjs

# Download sizes and times for each file (plain Python, nothing to install)
python3 perf/http-bench.py perf/results/http.json

# How long the site takes to build, and the size of every built file
python3 perf/bundle-bench.py perf/results/bundle.json 3

# Lighthouse, desktop and phone, then shorten the reports to the key numbers
npx --prefix perf lighthouse https://zmk-gui.vercel.app/ \
  --output=json --output-path=perf/results/lighthouse-desktop.json \
  --only-categories=performance --preset=desktop
npx --prefix perf lighthouse https://zmk-gui.vercel.app/ \
  --output=json --output-path=perf/results/lighthouse-mobile.json \
  --only-categories=performance
python3 perf/lighthouse-summary.py perf/results/lighthouse-summary.json \
  perf/results/lighthouse-desktop.json perf/results/lighthouse-mobile.json
```

Settings for `live-bench.mjs`, given as environment variables:

- `PERF_URL` — which address to test (default the live site).
- `PERF_OUT` — where to save the results file.
- `PERF_RUNS` — how many cold loads to measure (default 15).
- `PERF_WARMUP` — uncounted loads before measuring (default 2). These
  absorb first-run effects, such as a file not yet in Vercel's cache.
- `CHROME_BIN` — path to a Chromium browser, if not using Playwright's.

## What the tests do, and their limits

- **No keyboard is connected.** Without one, the editor screen cannot
  open. So the tests cover the start page, the key tester, the pop-up
  boxes, and theme changes. Drawing a real keyboard layout is not
  covered.
- **One computer, one network.** All numbers come from a single
  laptop, through Vercel's Hong Kong edge. Absolute times will differ
  elsewhere. Sizes and before/after differences are more reliable.
- **“Cold”** means a fresh browser profile with an empty cache for
  each load. After each load the test waits 2 seconds, then reads the
  timing numbers.
- **Slowed computer (4×)** slows only the processor, not the network.
  The Lighthouse phone test slows both, on paper. It is a simulation,
  not a test on a real phone.
- **Click and key timings** are measured inside the page: from the
  click or key press to the page changing on screen. Pop-up boxes are
  measured from the click to the box appearing, which adds a few
  milliseconds of test overhead. The first key press also starts the
  click sound, so it is slower than the rest.
- Memory numbers (`performance.memory`) only exist in Chromium and
  are approximate.
- To confirm the live site runs the same code as this repo, the
  deployed JavaScript file's size and hash are compared with a local
  build.
