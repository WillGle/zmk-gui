# Performance benchmarks

Everything here is benchmark tooling only. Nothing in `perf/` is shipped in
`dist/`; the harness installs its own dependencies under `perf/node_modules/`
(git-ignored).

Results recorded from the live site are in [`../PERFORMANCE.md`](../PERFORMANCE.md)
and raw JSON under `results/<date>/`.

## Setup

```sh
npm --prefix perf install
npx --prefix perf playwright install chromium   # or point CHROME_BIN at any Chromium
```

On NixOS the Playwright-downloaded Chromium cannot load system libraries;
use a Nix Chromium instead:

```sh
nix-shell -p chromium --run 'CHROME_BIN=$(which chromium) node perf/live-bench.mjs'
```

## Run

```sh
# Browser timings vs the live URL (cold desktop x15, CPU-4x, warm, mobile, interactions)
PERF_RUNS=15 PERF_OUT=perf/results/live.json node perf/live-bench.mjs

# HTTP timings / wire sizes / cache headers (stdlib Python, no install)
python3 perf/http-bench.py perf/results/http.json

# Build time + dist/ inventory (raw and gzip-9 sizes)
python3 perf/bundle-bench.py perf/results/bundle.json 3

# Lighthouse (desktop preset and default simulated mobile), then condense
npx --prefix perf lighthouse https://zmk-gui.vercel.app/ \
  --output=json --output-path=perf/results/lighthouse-desktop.json \
  --only-categories=performance --preset=desktop
npx --prefix perf lighthouse https://zmk-gui.vercel.app/ \
  --output=json --output-path=perf/results/lighthouse-mobile.json \
  --only-categories=performance
python3 perf/lighthouse-summary.py perf/results/lighthouse-summary.json \
  perf/results/lighthouse-desktop.json perf/results/lighthouse-mobile.json
```

Environment knobs for `live-bench.mjs`: `PERF_URL`, `PERF_OUT`, `PERF_RUNS`
(cold runs), `PERF_WARMUP` (uncounted cold runs first, default 2 — absorbs
first-launch and edge-cache-MISS outliers), `CHROME_BIN`.

## Methodology and caveats

- **No hardware.** Without a ZMK device the editor itself cannot render —
  the measurable surfaces are the connect screen (`#/`) and the keytest page
  (`#/keytest`), plus modals and theme switching. Editor render cost with a
  real layout is *not* measured here.
- **One machine, one network.** All numbers come from a single laptop on a
  single network path (Vercel edge reported as `hkg1`). Absolute TTFB/paint
  times will differ elsewhere; relative comparisons (cold vs warm vs
  CPU-throttled, bytes on the wire) are the durable part.
- **Cold = fresh browser context** (empty cache), 2 s settle before reading
  PerformanceObserver data (LCP/CLS/longtasks). Two uncounted warmup loads
  precede the counted cold runs.
- **CPU-4x** is CDP `Emulation.setCPUThrottlingRate` only — network is not
  throttled. Lighthouse *mobile* uses its default simulated Slow-4G + 4× CPU
  on a Moto-G-class target, which is a model, not a measurement.
- **Interaction timings** are in-page (dispatch → DOM mutation / next paint)
  for theme and key presses, and Playwright click → `dialog.open` observed
  for modals (includes a few ms of CDP round-trip). First key press also
  creates the WebAudio context used for the click sound.
- `performance.memory` (JS heap) is Chromium-only and approximate.
- Live bundle identity is verified by comparing the deployed JS hash/size
  against a local `npm run build`.
