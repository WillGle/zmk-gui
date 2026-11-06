# Documentation protocol

Status: Current — introduced 2026-11-06 at the user's request, using the
`open-branch` documentation system as a reference, adapted to this web editor.

## Location and authority

- `docs/README.md` is the documentation index; root README is the project entry.
- `tutorials/` teaches a complete first flow; `how-to/` describes a specific task;
  `reference/` supplies lookup facts; `explanation/` explains scope and decisions.
- `SRS/README.md` owns requirements and acceptance boundaries. Label observed
  behavior separately from proposals. Do not imply user approval of a draft.
- `backlog/README.md` is the single current work/status register. Do not create
  a competing TODO list, open-items tracker or roadmap for the same work.
- `backlog/notes/` preserves dated audit, planning and execution evidence.
  `SRS/srs.log` is a short headline ledger, with a relative link to each note.
- Keep existing `FORK.md`, `CHANGELOG.md`, LICENSE and NOTICE. `FORK.md` retains
  fork history; it is not a second backlog. Dated checks describe their own run.

## Change workflow

1. Read the index, SRS and affected backlog item. Assign a stable ID such as
   `UI-01` or `DOCS-001`; state scope and acceptance before source edits.
2. Create `backlog/notes/YYYY-MM-DD-<item>-NN.md` before source edits. Number
   notes per item, starting at `01`. Record inherited dirty files and scope.
3. Implement only authorized work. For a documentation-only task, record its
   scope without inventing source, device or deployment acceptance.
4. Run relevant checks. Complete the current note with exact commands, results,
   evidence limitations and follow-up. Once a note is finalized, preserve it;
   record later corrections or superseding evidence in a new linked note.
5. Update current backlog status, affected reader pages and SRS if requirements
   or acceptance boundaries changed. Append a dated headline and note link to
   `SRS/srs.log`. A documentation-only change also gets a note and ledger entry.
6. Check relative links and `git diff --check`. A passing build alone cannot
   close a behavior defect. Document source, fixture, real-device and deployed
   verification separately.

## Status and closure

`Backlog` → `Ready` → `In progress` → `Verification` → `Done`; use `Blocked`
with a concrete dependency when necessary. `Ready` requires authorized scope and
clear acceptance. An audit's completion does not close its findings. `Done`
requires evidence satisfying the item's acceptance; record the verification
scope, for example “documentation verified” or “verified locally with fixtures”.
Do not infer physical-device or deployment acceptance from either label.

Keep historical wording and counts. Add a correction note rather than rewriting
old results. Move a record only as an explicit documentation migration, repair
all in-repo incoming links and record the original path. Avoid parallel copies.

## Sprints and tasks

Name sprint books `backlog/SPRINT-###-<scope>.md`. Each book defines the goal,
requirement links, task IDs, files, execution order, acceptance and closure.
Reuse existing finding IDs as task IDs; do not duplicate the same work under new
IDs. Add a combined verification task when repairs interact.

The backlog owns the current sprint summary and task statuses. Sprint books own
detailed scope and steps; notes own dated results. Update them together when
scope or evidence changes. Planning is not execution authorization. A sprint is
Done only when all its required tasks have passing evidence; state the acceptance
scope explicitly. Add release records only when there is a release to manage.
