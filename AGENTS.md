# Working in this repo

Before you change anything, read [docs/README.md](docs/README.md), the
[documentation rules](docs/protocol.md), and the
[backlog](docs/backlog.md).

- Make small changes. Match the style. Do not add abstractions,
  dependencies, or features nobody asked for.
- Keep comments, LICENSE, NOTICE, and upstream attribution.
- Follow the protocol: get a backlog item ID, start an execution note
  in [docs/history.md](docs/history.md) before source edits, add a
  ledger line, and keep the backlog current. Keep old history sections
  unchanged. Docs alone never authorize code changes or device writes.
- Run cheap checks that fit the change. Do not add maintained tests
  unless asked. Say what you checked and what you did not check.
- For audits, give a flat list, worst first, with how to reproduce each
  fault, a bounded fix, and an acceptance test. Report other defects;
  do not fix them without asking.
- Keep explanations short and direct. Comments explain why.
- If missing information would change the scope, ask. Otherwise state
  your assumption and continue.

Firmware lives in the separate `zmk-curve-e` repo. Keep the Studio
transports and explicit Save unless a task says to change them.
