# Backlog

Status: Current. This is the only work and status list. Follow the
[protocol](protocol.md).

## Sprint 001 — UI layout

Done, checked with local browser fixtures. Physical keyboards and the
deployed site were not signed off. Task detail and evidence are in
[history](history.md#sprint-001-book).

## Tasks

| ID | Priority | Work | Requirement | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| UI-01 | High | Keep modifier and long binding labels inside keycaps | UI-REQ-01 | Done — browser fixtures | [History](history.md#ui-01--repair-and-evidence) |
| UI-02 | High | Keep the binding editor usable on short screens; keep scale stable | UI-REQ-02 | Done — browser fixtures | [History](history.md#ui-02--repair-and-evidence) |
| UI-03 | Medium | Make Auto scale match the visible keyboard | UI-REQ-03 | Done — browser fixtures | [History](history.md#ui-03--repair-and-evidence) |
| UI-04 | Medium | Stop status and error messages from resizing the workspace | UI-REQ-04 | Done — browser fixtures | [History](history.md#ui-04--repair-and-evidence) |
| S01-VERIFY | Normal | Check all Sprint 001 tasks together. Needs UI-01 to UI-04 first | UI-REQ-01–04 | Done — browser fixtures | [History](history.md#sprint-001--execution-and-combined-verification-note-02) |
| DOCS-001 | Normal | Add the documentation protocol and move the UI audit in | Docs only | Done — docs checked | [History](history.md#docs-001--documentation-setup) |
| DOCS-002 | Normal | Flatten docs, move history to one archive, rewrite in plain English | Docs only | Done — docs checked | [History](history.md#docs-002--execution-note-01-2026-12-15) |
| CLEAN-001 | Normal | Audit repo files; delete dead files; fix or list stale content | Repo hygiene | Done — source and build checks | [History](history.md#clean-001--note-01) |
| DEPS-001 | High | Fix `npm audit` findings so CI audit gate passes at low severity | CI green | Done — source and build checks | [History](history.md#deps-001--note-01) |
| PERF-001 | Normal | Cut wasted CI runs, parallel jobs, Storybook only on relevant changes | CI speed | Done — source and build checks | [History](history.md#perf-001--note-01) |

Notes:

- UI-01 to UI-04 were fixed in Sprint 001 with local fixture evidence.
- DOCS-001 changed no app code.
- Keep Done rows and their evidence. Do not delete history.
- New work needs approved scope, clear acceptance, and a note in
  [history](history.md) before code edits.
- Plan text alone does not approve code, device writes, or deployment.
