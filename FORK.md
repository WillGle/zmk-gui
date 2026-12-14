# Fork notes

This repo is a web fork of
[ZMK Studio](https://github.com/zmkfirmware/zmk-studio), made mainly for
Curve E. Other keyboards work if the firmware speaks the Studio
protocol over a browser USB or BLE transport. License: Apache-2.0. Keep
`LICENSE`, `NOTICE`, and upstream attribution.

- Upstream: https://github.com/zmkfirmware/zmk-studio
- Starting commit: `1bb6bb84a370c8917d8e4db15207087b26b3a844`
- This repo: https://github.com/WillGle/zmk-gui (branch `main`)
- Firmware: separate repo `zmk-curve-e`. Do not add firmware, BLE
  firmware, flashing, or dongle/ESB work here.

Old dated work logs moved to the
[history archive](docs/history.md#fork-logs) on 2026-12-15. This file
keeps only current facts.

## Run and build

See [Getting started](docs/getting-started.md). Build output is `dist/`.
The build does not fetch upstream release data, but `npm ci` still
needs the npm registry or a local cache.

Web Serial needs a supported browser, a secure site (HTTPS or
localhost), OS serial permission, and a device pick by the user. BLE
support is limited by browser and OS, as upstream.

## Host on Vercel

`vercel.json` sets up a static Vite site. No backend is needed.

1. Import this repo in Vercel. Keep the repo root as Root Directory.
2. Set Node.js to **22.x**. Build settings come from `vercel.json`.
3. No release token, signing keys, or Netlify hook is needed.
4. Open the site in a browser with Web Serial (USB needs Chrome or
   Edge). The browser may ask permission again on a new domain, and
   the OS may ask too. Close other apps that use the same port.
5. First check connection and layout reading. Saving to a real device
   is a separate, explicit user action.

A local build does not publish the site. Cloud build, HTTPS behavior,
and real-device use need their own checks.

## GitHub Actions and Dependabot

Two workflows run on Ubuntu 24.04 with Node 22. Action versions are
pinned to full commit IDs; comments in the workflows name the release.

- `web-build.yml` runs on push, pull request, and manual start,
  except docs-only changes (`docs/`, markdown files, issue
  templates). Two jobs run in parallel: `check` (`npm ci --no-audit`,
  `npm audit --audit-level=low`, `npm run lint`) and `build`
  (`npm ci --no-audit`, `npm run build`, then upload the
  `curve-e-web` artifact: `dist/`, `LICENSE`, `NOTICE`, kept 7 days).
- `storybook.yml` runs only when source, Storybook, or build files
  change. It builds Storybook to a temp folder (checked, not
  published).

Any audit finding at low or worse fails the `check` job.

`.github/dependabot.yml` checks GitHub Actions updates once a week and
groups them into one pull request. It does not update npm packages and
does not merge anything itself. Review and merge those PRs by hand.
No custom secrets are needed.

There are no deploy, release, signing, or firmware steps in Actions.
Vercel deploys through its own Git integration, if you set it up.
