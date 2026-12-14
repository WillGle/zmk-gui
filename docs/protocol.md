# Documentation rules

Status: Current. This page replaced `docs/PROTOCOL.md` on 2026-12-15
(item DOCS-002). The old text is kept in [history](history.md).

## Where things live

- [README.md](../README.md) — project entry page.
- [AGENTS.md](../AGENTS.md) — rules for agents (and humans) working here.
- [FORK.md](../FORK.md) — current fork, hosting, and CI facts only.
- `docs/` current pages — instructions for now: getting started,
  verification, code map, scope, requirements, backlog, this protocol.
- [history.md](history.md) — the only archive. Old results, the ledger,
  the Sprint 001 book, execution notes, old fork logs, and the upstream
  changelog live here. Its migration map records every old path.
- `LICENSE` and `NOTICE` — legal files. Do not edit them for docs work.

## Core rules

- One topic, one current page. Do not start a second to-do list.
- Current pages say what to do now. History says what happened then.
  Never use an old pass as proof that something works today.
- Keep upstream attribution and existing comments.

## Before you change code or docs

1. Read the [docs index](README.md), this protocol, and the
   [backlog](backlog.md) item you will touch.
2. Give the work a stable ID, such as `UI-01` or `DOCS-002`. Write the
   scope and the acceptance test before editing.
3. Start an execution note as a new section in
   [history](history.md), before source edits. Number notes per item:
   `01`, `02`, and so on. Write down any unfinished work you inherited.
4. Docs work also needs a note and a ledger line. Docs work proves
   nothing about the app, a device, or the deployed site.

Note format:

```markdown
## ITEM-ID — note NN

- Date / status:
- Intent and authorization:
- Requirement / backlog item (links and IDs):
- Files changed / inherited unfinished work:
- Decision and reason:
- Checks: exact commands or steps, and results
- Limits: source, test fixture, real device, deployed site
- Follow-up:
```

## After the change

1. Run the checks that fit the change. See
   [verification](verification.md).
2. Finish the note with exact commands, results, and limits.
3. Update the [backlog](backlog.md). Update current pages and
   [requirements](requirements.md) if rules or acceptance changed.
4. Add one dated ledger line in [history](history.md).
5. Check links and run `git diff --check`. A passing build alone does
   not close a screen or behavior bug.

## Status words

`Backlog` → `Ready` → `In progress` → `Verification` → `Done`.
Use `Blocked` only with a concrete reason.

- `Ready` needs approved scope and clear acceptance.
- `Done` needs evidence that meets the acceptance. Say how far the
  evidence goes, for example "docs checked" or "checked in browser
  fixtures only".
- An audit being done does not mean its findings are fixed.
- Never claim a real keyboard or deployed site works without evidence
  from that keyboard or site.

## History rules

- Never rewrite a finished history section. Correct it with a new
  section that links to the old one.
- Keep old counts, dates, and wording.
- Move or merge files only as a stated migration: record the old path
  in [history](history.md), fix all links, and leave no duplicate copy.
- Old sprint books are records now. Find Sprint 001 in
  [history](history.md).
- Planning is not permission. A sprint is done only when all required
  tasks have passing evidence, with the scope stated.

Docs do not authorize code changes, device writes, or deployment. Each
needs its own user approval.
