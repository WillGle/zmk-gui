# Check a change

Run commands from the repo root. Pick the checks that fit your change.

## Code changes

```sh
npm run lint
npm run build
```

If you changed components or demos, also run:

```sh
npm run build-storybook -- --disable-telemetry
```

## Documentation changes

1. Check every link in each changed file.
2. Open [README.md](../README.md) and [docs index](README.md). Follow
   each link on the path you changed.
3. Run `git diff --check`.

`git diff --check` checks whitespace only. It does not check links.
There is no `check:docs` command in this repo.

## Screen or UI changes

Use the cases in the linked item in [backlog](backlog.md) and
[requirements](requirements.md). Record:

- screen size,
- data source (test fixture or real device),
- steps you took,
- result for each case.

## Honest limits

- A passing build does not prove the screen works.
- A passing test fixture does not prove a real keyboard or the deployed
  site works.
- Write failed checks and limits in the execution note.
- Do not add maintained tests unless the user asks.
- Keep throwaway test files out of the repo. Save only the measurements
  that matter in the note.

Update the [backlog](backlog.md) and the note in
[history](history.md) before you say the work is done.
