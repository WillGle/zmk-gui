# Repository instructions

Read [docs/README.md](docs/README.md), the
[documentation protocol](docs/PROTOCOL.md) and the
[backlog](docs/backlog/README.md) before making changes.

- Make minimal changes, match existing style and preserve unrelated work.
  Avoid speculative abstractions, dependencies and unsolicited additions.
- Preserve comments, documentation, LICENSE, NOTICE and upstream attribution.
- Follow the documentation protocol: identify the backlog item, record source
  changes in an execution note and link it from `docs/SRS/srs.log`. Keep the
  backlog current; preserve historical notes. Documentation does not authorize
  implementation or device writes.
- Run cheap existing checks appropriate to the change. Do not add maintained
  tests unless asked. State what was verified and what remains unverified.
- For audits, report a flat list ranked by severity, with reproduction, bounded
  remediation and acceptance. Report unrelated defects without fixing them.
- Keep explanations short and direct. Comments explain why. Ask when missing
  information changes the scope; state routine assumptions and proceed.

Firmware belongs in the separate `zmk-curve-e` repository. Preserve existing
Studio transport and explicit Save semantics unless a task changes that scope.
