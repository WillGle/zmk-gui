# Verify a change

Status: Current. Run from the repository root; choose checks appropriate to scope.

For application changes:

```sh
npm run lint
npm run build
```

For component/demo changes, also run:

```sh
npm run build-storybook -- --disable-telemetry
```

For documentation-only changes, check each relative link from the containing
file, verify navigation from README and `docs/README.md`, and run
`git diff --check`. This checks whitespace only; it does not validate links or
Markdown rendering. There is currently no `check:docs` package script.

For UI fixes, use the scenarios in the linked backlog item and audit, including
short/narrow viewports and actual binding states. Record exact viewport, data
source, actions and results. Source review and build success are not browser
acceptance. Fixture success is not a physical keyboard or deployed-site result.

Do not add maintained tests unless requested. Keep disposable artifacts out of
the repository; preserve essential measurements in the execution note. Record
failed checks and limitations. Update the [backlog](../backlog/README.md), note
and [ledger](../SRS/srs.log) before claiming completion.
