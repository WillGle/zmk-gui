# History archive

Status: Record. This file is the single archive for old records. It was
created on 2026-12-15 by item DOCS-002. Text below is moved from the old
files without rewriting the results. Only headings and links were adjusted
for the new location. Current guidance lives in the pages linked from
[docs index](README.md), not here.

## How to use this file

- For current rules, use [protocol](protocol.md) and [backlog](backlog.md).
- For old evidence, find the section below. Each section names its source file.
- New execution notes are added as new sections here. Do not rewrite old sections.

## Migration map (2026-12-15)

| Old path | Now in this file |
| --- | --- |
| `docs/backlog/SPRINT-001-ui-layout.md` | [Sprint 001 book](#sprint-001-book) |
| `docs/backlog/notes/2026-11-06-UI-AUDIT-001-01.md` | [UI-AUDIT-001 — original UI audit](#ui-audit-001--original-ui-audit) |
| `docs/backlog/notes/2026-11-06-DOCS-001-01.md` | [DOCS-001 — documentation setup](#docs-001--documentation-setup) |
| `docs/backlog/notes/2026-11-06-SPRINT-001-01.md` | [SPRINT-001 — planning (note 01)](#sprint-001--planning-note-01) |
| `docs/backlog/notes/2026-11-06-SPRINT-001-02.md` | [SPRINT-001 — execution and combined verification (note 02)](#sprint-001--execution-and-combined-verification-note-02) |
| `docs/backlog/notes/2026-11-06-UI-01-01.md` | [UI-01 — repair and evidence](#ui-01--repair-and-evidence) |
| `docs/backlog/notes/2026-11-06-UI-02-01.md` | [UI-02 — repair and evidence](#ui-02--repair-and-evidence) |
| `docs/backlog/notes/2026-11-06-UI-03-01.md` | [UI-03 — repair and evidence](#ui-03--repair-and-evidence) |
| `docs/backlog/notes/2026-11-06-UI-04-01.md` | [UI-04 — repair and evidence](#ui-04--repair-and-evidence) |
| `docs/backlog/notes/README.md` | [Former notes index](#former-notes-index) |
| `FORK.md` | [Fork logs](#fork-logs) |
| `CHANGELOG.md` | [Upstream changelog](#upstream-changelog) |
| `docs/backlog/notes/2026-12-15-DOCS-002-01.md` | [DOCS-002 — execution note 01 (2026-12-15)](#docs-002--execution-note-01-2026-12-15) |
| `docs/SRS/srs.log` | [Ledger](#ledger) |
| `docs/backlog/README.md` | Superseded by [backlog](backlog.md); task rows kept there |
| `docs/SRS/README.md` | Superseded by [requirements](requirements.md); IDs kept there |
| `docs/PROTOCOL.md` | Superseded by [protocol](protocol.md) |
| `docs/tutorials/getting-started.md` | Superseded by [getting-started](getting-started.md) |
| `docs/how-to/verification.md` | Superseded by [verification](verification.md) |
| `docs/reference/architecture.md` | Superseded by [architecture](architecture.md) |
| `docs/explanation/scope.md` | Superseded by [scope](scope.md) |

## Ledger

Former file: `docs/SRS/srs.log`. One line per record.

```text
# Dated headline ledger; detailed evidence lives in the linked execution notes.
2026-11-06 | UI-AUDIT-001 | Imported original UI audit; UI-01–04 remain open; fixture evidence only | history.md#ui-audit-001--original-ui-audit
2026-11-06 | DOCS-001 | Documentation system introduced using open-branch as reference; documentation links and whitespace verified; no product acceptance | history.md#docs-001--documentation-setup
2026-11-06 | SPRINT-001 | UI-01–04 and S01-VERIFY organized into a planned sprint; execution not started; proposed requirements unchanged | history.md#sprint-001--planning-note-01
2026-11-06 | UI-01 | Repaired and verified locally with browser fixtures; device/deployment separate | history.md#ui-01--repair-and-evidence
2026-11-06 | UI-02 | Repaired and verified locally with browser fixtures; device/deployment separate | history.md#ui-02--repair-and-evidence
2026-11-06 | UI-03 | Repaired and verified locally with browser fixtures; device/deployment separate | history.md#ui-03--repair-and-evidence
2026-11-06 | UI-04 | Repaired and verified locally with browser fixtures; device/deployment separate | history.md#ui-04--repair-and-evidence
2026-11-06 | SPRINT-001 / S01-VERIFY | All five tasks complete locally; 1110 main assertions, 65 extra checks and six ring cases; lint/build/Storybook passed; review correction verified | history.md#sprint-001--execution-and-combined-verification-note-02
2026-12-15 | DOCS-002 | Docs flattened, history moved to docs/history.md, current pages rewritten in plain English; link/anchor check, lint and build passed; documentation verified only | history.md#docs-002--execution-note-01-2026-12-15
2026-12-15 | CLEAN-001 | File audit: no dead tracked files; deleted stale setup logs and dist/ output; lint/build/link checks passed | history.md#clean-001--note-01
2026-12-15 | DEPS-001 | Fixed 17 audit vulnerabilities (audit fix, @typescript-eslint 8.76, scoped glob overrides); audit/lint/build/Storybook pass locally; remote CI pending push | history.md#deps-001--note-01
2026-12-15 | PERF-001 | CI split into parallel check/build jobs, Storybook own path-gated workflow, docs-only pushes skipped; YAML and path simulation verified; remote triggers pending push | history.md#perf-001--note-01
```

## Sprint 001 book


Former file: `docs/backlog/SPRINT-001-ui-layout.md`.

## Sprint 001 — stable keyboard layout and readable bindings

Status authority: [current backlog](backlog.md). Execution complete; local browser-fixture acceptance.

**Goal:** keep keycap labels readable and keyboard scale stable while editing
bindings, including short and narrow screens.

**Approach:** retain existing React components, metadata-driven bindings and
Studio behavior. Correct keycap content bounds, panel allocation and scaled
geometry within their current owners; add no dependencies or maintained tests.

**Requirements:** [UI-REQ-01–04](requirements.md).
**Evidence:** [UI-AUDIT-001](history.md#ui-audit-001--original-ui-audit).
**Planning record:** [SPRINT-001 note 01](history.md#sprint-001--planning-note-01).

The original sprint was planning-only. The user subsequently authorized clearing
all tasks; [execution note 02](history.md#sprint-001--execution-and-combined-verification-note-02) records repairs,
verification and review. No device writes or deployment were performed.

### Tasks and order

Task status is maintained in the backlog, not duplicated here. Execute in the
order below. Each repair starts with reproducing its audit case, creates a new
execution note, and ends with the item's focused verification and documentation.
Preserve the inherited partial `Keyboard.tsx` change and unrelated working state.

#### UI-01 — contain keycap labels

Files: `src/keyboard/Key.tsx`, `src/keyboard/HidUsageLabel.tsx`; adjust
`src/hid-usages.ts` only if compact display labels require it. Keep full tooltip
and accessible binding descriptions; do not change HID encoding or semantics.

- [x] Reproduce Shift plus a fixed modifier in a 1U key; record baseline bounds.
- [x] Reserve distinct space for heading and binding; choose compact modifier
  notation and bounded wrapping without hiding the complete binding from users.
- [x] Verify ordinary keys, Shift, several modifiers and long media labels at
  Auto and manual zoom. Text must stay inside its key and clear of its heading
  and neighboring keys. Record chosen notation and full-label access.

#### UI-02 — preserve usable keyboard and binding regions

File: `src/keyboard/Keyboard.tsx`. Treat the prior 40% row as partial work,
not the accepted final layout. Preserve existing selection and RPC handlers.

- [x] Reproduce editor collapse at 844×390 and 320×568 using the complete shell.
- [x] Define the short-screen layout so binding inputs remain readable and
  reachable; keep long editor content scrolling within a deliberate region.
- [x] Verify empty selection, selecting keys repeatedly and switching between
  zero-, one- and two-parameter behaviors. On each unchanged viewport, these
  actions must preserve keyboard scale. Check many layers and long layer names.

#### UI-03 — align Auto scale and layout footprint

Files: `src/keyboard/PhysicalLayout.tsx`, and its container in
`src/keyboard/Keyboard.tsx` if required. Preserve existing `LayoutZoom` values,
zoom persistence and manual zoom controls. Depends on UI-02's region sizing.

- [x] Reproduce blank scrollable overflow in Auto at 390×844.
- [x] Calculate fit from usable content dimensions and align the scrollable
  footprint with scaled geometry; retain deliberate edge access in manual zoom.
- [x] Verify Auto at each target size, repeated resize, layout changes and zoom
  switching. Check 25%, 50%, 75%, 100%, 125%, 150% and 200%; edge keys and focus
  outlines must remain reachable. Inspect rotated geometry where fixtures exist;
  record unavailable real-board geometry coverage explicitly.

#### UI-04 — stabilize status and error presentation

Files: `src/App.tsx`, `src/keyboard/Keyboard.tsx`; change `src/AppHeader.tsx`
only if status wrapping requires it. Depends on UI-02 and UI-03. Preserve error
messages, retry, pending/disabled states and explicit Save/Discard behavior.

- [x] Reproduce scale changes with an application error banner in landscape;
  separately exercise long sidebar error text and header status changes.
- [x] Bound status/sidebar layout so messages remain readable without changing
  the keyboard workspace dimensions during ordinary editing.
- [x] Verify saving, saved, failure and retry with short and long messages.
  Preserve scale, selected key, usable editor controls and keyboard focus.

#### S01-VERIFY — combined verification and closure

Depends on UI-01–04. No additional product features belong in this task.

- [x] Run `npm run lint` and `npm run build`; record complete results. Run
  `npm run build-storybook -- --disable-telemetry` if demos/components changed.
- [x] Exercise the full shell at 1440×900, 1024×768, 390×844, 844×390 and 320×568:
  select keys repeatedly, switch layers/bindings, search with no matches, toggle
  modifiers, resize, scroll edge keys, and show errors/retry. Check keyboard
  focus and text containment. Verify combined behavior after all repairs.
- [x] Record viewport, fixture geometry, actions, measurements and limits in a
  new sprint note. Keep fixture evidence separate from physical-device and
  deployed-browser acceptance. Never write a device solely to close this sprint.
- [x] Update the backlog and SRS with actual decisions and evidence; append the
  linked ledger headline. Preserve the original audit and planning note.

### Closure

All five tasks require linked passing evidence. Build success alone is
insufficient. A blocked or unverified acceptance case stays open. Sprint closure
must state its scope (for example, local browser fixtures); it must not imply
physical keyboard, transport, firmware, deployment or whole-product acceptance.

Excluded: firmware changes, transport redesign, new binding types, general UI
redesign, unrelated refactoring and a new maintained test framework.

Final result: UI-01–04 and S01-VERIFY are complete within local browser-fixture
scope. See [execution note 02](history.md#sprint-001--execution-and-combined-verification-note-02) for the full
verification matrix and limits. The original planning/audit records are preserved.

## UI-AUDIT-001 — original UI audit


Former file: `docs/backlog/notes/2026-11-06-UI-AUDIT-001-01.md`.

## UI layout and keycap audit — 2026-11-06

### Document context

At the time of this audit, the repository had no dedicated documentation protocol. `README.md`
is the entry point, `FORK.md` records fork scope and local verification, and
`CHANGELOG.md` contains upstream release history. This file is the record for
this UI audit; it does not introduce a repository-wide documentation process.

### Scope and evidence

Review keyboard scale, binding-panel space, keycap labels, scrolling and layout
changes caused by status messages. The reported user case is a Key Press binding
with a fixed modifier such as Shift: its label wraps into several lines and
overflows the keycap.

Source review and Chromium probes used the real UI components with synthetic
RPC responses and a rectangular 60-key layout. Viewports: 1440×900, 1024×768,
390×844, 844×390 and 320×568. The harness reproduced the application shell and
injected an error banner; these measurements are fixture evidence, not proof of
the real keyboard geometry, transport or firmware behavior. No physical device
was connected or written during this audit.

Temporary scripts and screenshots under `/tmp` are disposable and are not
required repository artifacts. No maintained tests were added.

### Existing partial fix

The preceding change in `src/keyboard/Keyboard.tsx` reserves a binding row using
`minmax(0,40%)` and allows its content to scroll. Selecting a key kept the
keyboard viewport and scale stable in the desktop fixture. Build and lint
passed during that change.

This is a partial fix. The initial isolated layout check did not include the
complete header, layer controls and footer. The later component-level audit
found that the binding row can still collapse on short screens. The 40% setting
must not be treated as full responsive acceptance.

### Findings

1. **UI-01 — High: modifier labels overflow keycaps.** Status: open; not started.
   Sources: [Key.tsx](../src/keyboard/Key.tsx),
   [HidUsageLabel.tsx](../src/keyboard/HidUsageLabel.tsx),
   [hid-usages.ts](../src/hid-usages.ts).
   Reproduce with Key Press, Left Shift and an implicit Left Shift modifier.
   The short label is `L Shift + Shft`. In the fixture the key's content height
   was 70 px against an internal height of 44 px, before scaling. Labels wrap
   freely, and the behavior heading has no separate reserved content area.
   Suggested fix: use compact modifier notation, reserve separate heading and
   binding areas, and bound the label to at most two lines. Keep the complete
   binding accessible through the binding panel and tooltip; clipping alone is
   not sufficient.
   Acceptance: ordinary keys, Shift, multiple modifiers and long media labels
   remain within a 1U key, without overlapping the heading or neighboring keys,
   at Auto and supported manual zoom levels.

2. **UI-02 — High: the binding panel collapses on short screens.**
   Status: open; the preceding 40% change is insufficient.
   Source: [Keyboard.tsx](../src/keyboard/Keyboard.tsx).
   At 844×390 the selected binding panel was about 46 px high for 596 px of
   content. At 320×568 it was 32 px high and below the initial visible area.
   The keyboard's 16em minimum, controls and shell consume the available height;
   the percentage row does not guarantee usable editor space.
   Suggested fix: handle short viewports explicitly, preserving a usable editor
   height and reachable controls. Choose a deliberate scrolling layout when both
   regions cannot fit.
   Acceptance: the binding editor remains readable and reachable at all five
   audited sizes, including landscape, without a tiny nested scrolling strip.
   Changing binding type or selecting another key must not change keyboard scale.

3. **UI-03 — Medium: Auto leaves excess scrollable space.**
   Status: open; not started.
   Source: [PhysicalLayout.tsx](../src/keyboard/PhysicalLayout.tsx).
   At 390×844 the scaled keyboard was about 370 px wide, but its 390 px viewport
   had a scroll width of 587 px. CSS transforms change the rendered size without
   shrinking the original layout box. Auto also measures the parent's client
   dimensions without subtracting its actual padding.
   Suggested fix: make the layout footprint agree with the scaled geometry and
   calculate fit from the available content area.
   Acceptance: Auto fits the visible keys without blank scrollable overflow;
   manual zoom still allows reaching every edge key and its focus outline.

4. **UI-04 — Medium: status messages can move and rescale the keyboard.**
   Status: open; not started.
   Sources: [App.tsx](../src/App.tsx),
   [Keyboard.tsx](../src/keyboard/Keyboard.tsx).
   The application error banner adds a grid row; sidebar error text can also
   affect the content-sized sidebar width. In the 844×390 fixture, injecting
   the application banner changed scale from approximately 0.88 to 0.73 and
   further compressed the editor. The sidebar-error path was reviewed in source,
   not separately reproduced.
   Suggested fix: constrain sidebar width and provide a stable, readable location
   for status messages that does not unexpectedly resize the keyboard workspace.
   Acceptance: saving, saved, save failure and retry states, including long error
   messages, preserve keyboard scale and leave the selected key and editor usable.

### Verification when addressing these findings

Use the five viewport sizes above and check ordinary, modifier, multiple-modifier
and long-label bindings; switch keys, layers and binding types repeatedly. Include
empty selection, search with no matches, error/retry, Auto and manual zoom,
keyboard focus, and scrolling to edge keys. Check narrow and short layouts with
long layer names and multiple layers. Run existing lint and build checks after
implementation changes. No new maintained tests are required by this audit.

The findings remain open until their acceptance conditions have fresh evidence.
Source inspection, successful build and fixture checks do not establish physical
keyboard or deployed-browser acceptance. Popover/modal placement, mobile virtual
keyboards, browser zoom, rotated physical layouts and a complete accessibility
review remain outside the verified coverage of this audit.

### Filing update — 2026-11-06

Moved from root `UI_AUDIT.md` when the documentation system was introduced.
The findings and measurements above remain the original audit record. Current
status is maintained in the [backlog](backlog.md); subsequent work adds a new
note rather than rewriting this evidence.

## DOCS-001 — documentation setup


Former file: `docs/backlog/notes/2026-11-06-DOCS-001-01.md`.

## DOCS-001 — note 01

- Date / status: 2026-11-06 / Done — documentation verified.
- Intent and authorization: user requested inspecting `~/dev/open-branch` and
  building a similar documentation system in this repository. Documentation only.
- Reference inspected: `open-branch/AGENTS.md`, `start-here.md`, `docs/README.md`,
  `docs/backlog/README.md`, `docs/backlog/notes/README.md`, `docs/SRS/srs.log`.
- Backlog: [DOCS-001](backlog.md). Requirement: establish documentation
  governance; no application requirement is approved or closed by this task.
- Files changed: root `AGENTS.md` and `README.md`; `docs/README.md`,
  `docs/PROTOCOL.md`, `docs/SRS/README.md`, `docs/SRS/srs.log`,
  `docs/backlog/README.md`, `docs/backlog/notes/README.md`, this note,
  `docs/tutorials/getting-started.md`, `docs/how-to/verification.md`,
  `docs/reference/architecture.md`, `docs/explanation/scope.md`.
  Root `UI_AUDIT.md` moved to
  [the audit note](history.md#ui-audit-001--original-ui-audit), fixing relative links and adding
  its filing history. Its no-protocol statement is labeled as audit-time context.
- Inherited dirty state: `src/keyboard/Keyboard.tsx` from the preceding partial
  scale fix; `README.md` and the untracked audit from the preceding documentation
  task. No application source was changed here.
- Decision: use one documentation index, one current backlog, a compact SRS scope
  page, append-only execution records and a short linked ledger. Populate the four
  reader-document categories without empty scaffolding, new dependencies or
  invented sprints/releases. Existing root fork and release history stay in place.
- Verification: a disposable Python 3 link/navigation check passed for 13 Markdown
  files, 54 relative links and two ledger links; every `docs/` Markdown page has
  an incoming link. It also checked all four UI IDs remain in the audit and
  backlog, and the former root audit copy is absent. `git diff --check` passed.
  These checks cover local paths and whitespace, not browser rendering or
  external links.
- Evidence limits: documentation setup only; no fresh application, device,
  browser or deployment acceptance. Prior audit findings UI-01–04 stay open.
- Follow-up: UI implementation requires its own
  authorized scope and evidence. Proposed UI criteria remain Proposed.

## SPRINT-001 — planning (note 01)


Former file: `docs/backlog/notes/2026-11-06-SPRINT-001-01.md`.

## SPRINT-001 — note 01

- Date / status: 2026-11-06 / Planning recorded; implementation not started.
- Intent and authorization: user asked to organize tasks into a sprint following
  the backlog discussion. This note records sprint creation, not source repairs.
- Requirement / backlog: [UI-REQ-01–04](requirements.md),
  [current backlog](backlog.md), [Sprint 001](history.md#sprint-001-book).
- Files changed: `docs/backlog/SPRINT-001-ui-layout.md`,
  `docs/backlog/README.md`, `docs/backlog/notes/README.md`, this note,
  `docs/PROTOCOL.md`, `docs/README.md`, `docs/SRS/srs.log`.
- Inherited state: root `README.md` and `src/keyboard/Keyboard.tsx` modified;
  `AGENTS.md` and `docs/` untracked from preceding tasks. Preserved.
- Decision: keep existing finding IDs UI-01–04 as repair tasks and add one
  combined verification task S01-VERIFY. Sprint books own detailed scope and
  sequence; the single backlog owns current statuses. No competing task tracker.
- Verification: disposable Python 3 checks passed for 15 Markdown files, 66
  relative links, three ledger links and all five task mappings between sprint
  and backlog. `git diff --check` passed. This does not check browser rendering.
- Evidence and limits: planning/documentation only. No new UI, browser, device
  or deployment acceptance. Proposed SRS criteria remain Proposed.
- Follow-up: authorize sprint execution and confirm candidate acceptance before
  source edits; add execution notes with fresh evidence for each task.

## SPRINT-001 — execution and combined verification (note 02)


Former file: `docs/backlog/notes/2026-11-06-SPRINT-001-02.md`.

## SPRINT-001 — note 02

- Date / status: 2026-11-06 / Done — verified locally with browser fixtures.
- Authorization: user explicitly requested clearing every task in [Sprint 001](history.md#sprint-001-book). This supersedes the planning-only boundary of note 01 for this sprint.
- Scope: UI-01–04 and S01-VERIFY, including all five viewport cases and manual zoom levels. No firmware, transport, device writes, deployment or maintained tests.
- Execution: inline using existing checkout; preserve inherited dirty source/documents. Use protocol notes as the task ledger and disposable browser probes under `/tmp` instead of adding a parallel skill workspace or test framework. No commits or worktree changes are required by the sprint.
- Acceptance: execute the sprint cases as written, preserving the existing live-edit and explicit-Save boundary. This is scoped local UI acceptance, not whole-product SRS signoff.
- Task evidence: [UI-01](history.md#ui-01--repair-and-evidence), [UI-02](history.md#ui-02--repair-and-evidence), [UI-03](history.md#ui-03--repair-and-evidence), [UI-04](history.md#ui-04--repair-and-evidence).

### Baseline and final matrix

The disposable harness loads the actual `App.tsx`, connection modal, header,
Keyboard, pickers and footer through Vite. Browser interception substitutes only
Studio connection creation, serial transport and RPC responses. It clicks USB to
enter a synthetic unlocked session; no physical port is selected. Synthetic data:
60 keys in 15 columns × 4 rows; Shift + Left Shift, eight modifiers + A, long
consumer label and plain A; zero-, one- and two-parameter behaviors. Extra cases
use 16 long-named layers and ±15° rotated keys about explicit (0,0) origins.

| Viewport | Baseline editor height | Final editor height | Final Auto viewport / horizontal scroll width | Final 1U rendered width |
| --- | --- | --- | --- | --- |
| 1440×900 | 324.8 px | 305.61 px | 1248 / 1248 px | 76 px |
| 1024×768 | 272 px in original audit | 288 px | 832 / 832 px | 50 px |
| 390×844 | 242.34 px | 288 px | 390 / 390 px | 22.38 px |
| 844×390 | 46 px | 288 px | 652 / 652 px | 31.85 px |
| 320×568 | 32 px | 288 px | 320 / 320 px | 18 px |

On short screens the workspace scrolls vertically to the editor; its controls
remain full size. At Auto on a phone the whole 60-key layout is necessarily
small; manual zoom remains available and scrollable. Labels use compact notation
and at most two lines, with complete content in tooltips/accessible descriptions.

### Commands and results

- `node /tmp/zmk-sprint-baseline.cjs`: reproduced all four findings before their
  repairs, including actual Save-failure handling through App.
- `node /tmp/zmk-sprint-verify.cjs`: **1,110 assertions passed**, five viewport
  groups, no page errors. Includes 60 keycap bounds/tooltip checks per size,
  repeated key selection, keyboard Enter/focus, no-match binding search,
  zero/one/two parameter behaviors, actual modifier edits, layer changes,
  key/media popover open/Escape, all seven zoom options 25–200%, edge key reach,
  delayed Save/disabled state, long Save and binding errors, retry, unchanged
  scale/workspace dimensions and selected-key/focus recovery.
- `node /tmp/zmk-sprint-extra.cjs`: **65 checks passed**, five viewport groups:
  16 long-named layers, last-layer reach, no horizontal root overflow, editor
  reach, persisted 150% zoom on reload/reconnect, repeated resize/return, real
  layout picker switching and rotated geometry bounds at Auto and 200%.
- `node /tmp/zmk-sprint-ring-verify.cjs`: **six cases passed**, a single key at
  0° and ±45°, 200% and Auto 5.58–7.31×; expanded selection/focus ring bounds fit
  the footprint and Auto has no extra scroll. Fixed the reviewer-identified
  unscaled-gutter defect after reproducing it visually.
- `node /tmp/zmk-search-observe.cjs`: opening the actual HID picker then searching
  `volume` returned five matching volume options. Early probes attempted typing
  into a closed/unsettled picker and clicking React Aria's visually hidden
  checkbox input; final probes use the visible label/button and settled scroll.
  Those harness failures were not counted as passing acceptance.
- `npm run lint`: passed, zero errors/warnings.
- `npm run build`: passed. Existing Rollup annotations/chunk-size warnings remain.
- `npm run build-storybook -- --disable-telemetry --output-dir /tmp/zmk-sprint-storybook`:
  passed on final source after the gutter correction. Initial sandbox run
  could not read network interfaces; approved rerun runs outside sandbox.
- Documentation gate: passed for 20 Markdown files, 96 relative links, eight
  ledger links; every page has an incoming link. All five task-to-evidence
  mappings are present and no sprint checkbox remains open. `git diff --check`
  passed. Link checking covers local targets, not external websites.

Disposable scripts, JSON and screenshots under `/tmp` are supporting run
artifacts, not maintained tests or guaranteed checkout artifacts. Essential
inputs, measured outcomes and limits are recorded here. No package/dependency,
lockfile, firmware, transport or RPC mutation semantics changed.

### Review and decisions

Independent read-only source review found one actionable P2 (Auto >2× clipped
selection/focus gutter); it is fixed and the final matrices rerun. No remaining
actionable source findings were reported. The reviewer could not run its own
Chromium probe because automatic approval review reached a usage limit; the
coordinator subsequently ran the reproduction and final ring check successfully.
Source review is independent; browser evidence is the coordinator's.

Decisions within the sprint: use compact modifier notation plus full tooltips;
use a vertically scrolling workspace on short screens instead of collapsing the
editor; reserve error/status space to preserve scale. These trade some empty
space and simultaneous visibility on short screens for stable, usable controls.
Preserve all pre-existing dirty work and use notes as the sole execution ledger.

Declined review scope: unrelated pre-existing behavior rendering, firmware and
transport correctness, physical-device acceptance and deployment. These are
outside the sprint's explicit boundary, not implicitly accepted or silently fixed.
No commit, merge, push or deployment is performed. No physical-keyboard geometry,
OS transport, browser virtual keyboard or deployed-site acceptance is claimed.

### Completion audit

UI-01–04 have individual evidence above; S01-VERIFY covers the combined flow,
all five viewport sizes, every specified manual zoom and the review correction.
The final lint/build/Storybook runs passed. Documentation links/traceability and
whitespace checks are recorded below. Every task is checked off in the sprint,
current statuses link to individual notes, and SRS/ledger reflect local acceptance.

## UI-01 — repair and evidence


Former file: `docs/backlog/notes/2026-11-06-UI-01-01.md`.

## UI-01 — note 01

- Date / status: 2026-11-06 / Done — verified locally with browser fixtures.
- Authorization: user requested clearing all tasks in Sprint 001.
- Scope: Contain keycap labels; preserve full binding descriptions.
- Requirements / tasks: [SRS](requirements.md), [Sprint 001](history.md#sprint-001-book), [backlog](backlog.md).
- Inherited state: `src/keyboard/Keyboard.tsx` contains the partial 40% change; root README, AGENTS and docs changes from prior tasks are preserved.
- Files: `src/keyboard/Key.tsx`, `src/keyboard/HidUsageLabel.tsx`, `src/hid-usages.ts`.
- Baseline: Shift + fixed Left Shift rendered `L Shift + Shft` into 70 px of content inside a 44 px key body, reproduced on the real App with synthetic transport/RPC.
- Decision: short modifiers use LC/LS/LA/LG/RC/RS/RA/RG, joined with `+`. Example: `LS+Shft`. Heading has a separate truncated row; binding content is capped at two 14 px lines with bounded overflow. The complete binding stays in button accessible labels/title and label title; no HID value or RPC semantics changed. Very long combinations/media names use ellipsis; they are not squeezed into unreadably small key-local fonts.
- Verification: `node /tmp/zmk-sprint-verify.cjs` passed 1,110 assertions across the five sprint viewports, including all 60 keycaps with Shift, all eight modifiers, long consumer labels and normal A. Key body scroll height/width no longer exceeds client bounds. Full descriptions/tooltips checked. Manual zoom options 25–200% and keyboard selection/focus passed. [Combined evidence](history.md#sprint-001--execution-and-combined-verification-note-02).
- Limits: local source and browser fixtures only; no physical-device writes or deployment.

## UI-02 — repair and evidence


Former file: `docs/backlog/notes/2026-11-06-UI-02-01.md`.

## UI-02 — note 01

- Date / status: 2026-11-06 / Done — verified locally with browser fixtures.
- Authorization: user requested clearing all tasks in Sprint 001.
- Scope: Keep editor and keyboard regions usable and stable on short screens.
- Requirements / tasks: [SRS](requirements.md), [Sprint 001](history.md#sprint-001-book), [backlog](backlog.md).
- Inherited state: `src/keyboard/Keyboard.tsx` contains the partial 40% change; root README, AGENTS and docs changes from prior tasks are preserved.
- Files: `src/keyboard/Keyboard.tsx`, `src/keyboard/LayerPicker.tsx`.
- Baseline: binding panel collapsed to 46 px at 844×390 and 32 px at 320×568; the latter started below the initial viewport.
- Decision: keyboard region minimum 14rem and binding region minimum 18rem; when they cannot both fit, the workspace scrolls instead of shrinking editor inputs into a tiny strip. Header/zoom row is separate from the keyboard viewport. Mobile layout/layer controls use a fixed 7rem row, with horizontally scrolling layers and truncated long names with titles. Desktop sidebar width is 12rem. Only layout classes and accessibility region identifiers changed; selection/RPC handlers are unchanged.
- Verification: main matrix passed all five viewports, empty/selected state, repeated keys, zero/one/two parameter behaviors, modifiers and no-match binding search. Editor height is 288 px at four sizes and 305.61 px at 1440×900. Scale stayed unchanged on selection/parameter changes. Extra matrix passed 16 layers with long unbroken names, selecting the final layer and reaching editor controls on every size; no root horizontal overflow. [Combined evidence](history.md#sprint-001--execution-and-combined-verification-note-02).
- Limits: local source and browser fixtures only; no physical-device writes or deployment.

## UI-03 — repair and evidence


Former file: `docs/backlog/notes/2026-11-06-UI-03-01.md`.

## UI-03 — note 01

- Date / status: 2026-11-06 / Done — verified locally with browser fixtures.
- Authorization: user requested clearing all tasks in Sprint 001.
- Scope: Fit Auto to usable content dimensions and align scaled scroll footprint.
- Requirements / tasks: [SRS](requirements.md), [Sprint 001](history.md#sprint-001-book), [backlog](backlog.md).
- Inherited state: `src/keyboard/Keyboard.tsx` contains the partial 40% change; root README, AGENTS and docs changes from prior tasks are preserved.
- Files: `src/keyboard/PhysicalLayout.tsx`, keyboard viewport in `src/keyboard/Keyboard.tsx`.
- Baseline: at 390×844 Auto's 390 px viewport retained a 587 px horizontal scroll footprint; canvas remained at its original layout dimensions despite CSS scaling.
- Decision: a clipped outer footprint has actual scaled dimensions; its inner canvas scales from top left. Auto uses parent content dimensions after actual padding. Rotated corner bounds include negative coordinates and explicit zero origins. An 8px natural gutter scales with the canvas, preserving focus and selection rings. Parent ResizeObserver and geometry dimensions trigger recalculation. Existing manual zoom values/storage are unchanged.
- Review correction: independent source review identified fixed unscaled gutter clipping for small layouts with Auto above 2×. A disposable 45° single-key Auto screenshot reproduced top-ring clipping; the scaled gutter fixed it. This expands verification within UI-03, not the product scope.
- Verification: `node /tmp/zmk-sprint-verify.cjs` passed all seven manual zoom choices on all five sizes, edge-key scrolling/click/focus and Auto restoration. Auto has no horizontal or vertical excess scroll in each target viewport. `node /tmp/zmk-sprint-extra.cjs` passed 65 checks covering resize-return, persisted 150% across reload/reconnect, layout switching and rotated 60-key geometry at Auto/200%. `node /tmp/zmk-sprint-ring-verify.cjs` passed six cases: unrotated/±45° at 200% and Auto 5.58–7.31×, checking conservative expanded ring bounds inside the footprint. [Combined evidence](history.md#sprint-001--execution-and-combined-verification-note-02).
- Limits: local source and browser fixtures only; no physical-device writes or deployment.

## UI-04 — repair and evidence


Former file: `docs/backlog/notes/2026-11-06-UI-04-01.md`.

## UI-04 — note 01

- Date / status: 2026-11-06 / Done — verified locally with browser fixtures.
- Authorization: user requested clearing all tasks in Sprint 001.
- Scope: Keep status and error messages from resizing the workspace.
- Requirements / tasks: [SRS](requirements.md), [Sprint 001](history.md#sprint-001-book), [backlog](backlog.md).
- Inherited state: `src/keyboard/Keyboard.tsx` contains the partial 40% change; root README, AGENTS and docs changes from prior tasks are preserved.
- Files: `src/App.tsx`, `src/AppHeader.tsx`, `src/keyboard/Keyboard.tsx`.
- Baseline: long Save failure added a shell row and expanded sidebar; at 844×390 the fixture changed key width from 40.48 px to 33.70 px and left only a 32 px binding panel.
- Decision: reserve a scrollable 3rem application error row; reserve a 2rem sidebar error slot. Sidebar width is fixed and messages wrap/scroll within it. Header and footer tracks are fixed per breakpoint; status text has bounded height, and action controls do not reflow with status wording. Both error sources retain their messages; pending state, Save/Discard, retries and selection semantics are unchanged.
- Verification: main matrix passed Saving (delayed request/disabled control), Save failure with a long message, successful retry, separate long binding/sidebar failure and successful binding retry on all five viewports. Both alerts are present for binding failure; keyboard dimensions/scale stay constant, selected key is retained, editor stays usable, and focus recovers. No browser page errors. [Combined evidence](history.md#sprint-001--execution-and-combined-verification-note-02).
- Limits: local source and browser fixtures only; no physical-device writes or deployment.

## Former notes index


Former file: `docs/backlog/notes/README.md`.

## Execution notes

Status: Current. Notes are records; current status is in the
[backlog](backlog.md). Follow the [protocol](protocol.md).

Name: `YYYY-MM-DD-<item>-NN.md`, sequence per item. A finalized note is preserved;
append corrections and later results as a new note linking the earlier one.

```markdown
# ITEM-ID — note NN

- Date / status: YYYY-MM-DD / In progress
- Intent and authorization:
- Requirement / backlog: relative links and IDs
- Files changed / inherited dirty state:
- Decision and reason:
- Verification: exact commands or scenarios and results
- Evidence and limits: source, fixture, real device, deployed browser
- Follow-up:
```

### Records

- [UI-AUDIT-001 — original UI audit](history.md#ui-audit-001--original-ui-audit)
- [DOCS-001 — documentation setup](history.md#docs-001--documentation-setup)
- [SPRINT-001 — planning](history.md#sprint-001--planning-note-01)

- [SPRINT-001 — execution, combined verification and review](history.md#sprint-001--execution-and-combined-verification-note-02)
- [UI-01 — repair and evidence](history.md#ui-01--repair-and-evidence)
- [UI-02 — repair and evidence](history.md#ui-02--repair-and-evidence)
- [UI-03 — repair and evidence](history.md#ui-03--repair-and-evidence)
- [UI-04 — repair and evidence](history.md#ui-04--repair-and-evidence)

## Fork logs


Former file: `FORK.md`, dated sections from "Local upgrade verification" onward. The current part of FORK.md stays at the original path.

Local upgrade verification: official release/commit/action inputs verified,
checksum-verified actionlint 1.7.12 passed, workflow and Dependabot YAML/config
checks passed, and the install/audit/lint/web-build/Storybook commands passed
locally. npm audit reported zero vulnerabilities. Existing bundle-size warnings
remain. GitHub-hosted runner execution, Dependabot PR creation and artifact
upload remain unverified; these changes have not been pushed or deployed.

### Dependency and lint follow-up — 2026-10-28

Current local validation supersedes the older lint/audit counts in the historical
verification sections below: **npm audit: 0 advisories; ESLint: 0 errors and
0 warnings**, with all existing lint rules and `--max-warnings 0` retained.
This describes the registry advisory database at verification time, not a claim
that the application has no security defects.

- Updated affected transitive dependencies within existing supported ranges,
  including Babel, matching/glob utilities, YAML parsers and protobufjs.
  Studio client remains 0.0.18, Storybook 8.6.19 and Vite 6.4.5.
- Studio's `protobufjs` runtime is now 7.6.6, with `@protobufjs/utf8` 1.1.2,
  satisfying the client's existing `^7.3.2` dependency. Generated schemas,
  transport adapters and wire framing are unchanged.
- The only override is scoped to `@storybook/addon-actions` → `uuid ^11.1.1`.
  Storybook 8 requests uuid 9; its action handler uses the compatible `v4()` API.
  CommonJS loading and the static Storybook browser action were verified
  (a key click emitted an action with a valid UUID v4). Recheck/remove the
  override when upgrading Storybook to a version declaring a patched uuid.
- Repaired lint without disabling rules: safe `const` declarations, typed
  notification publication/subscription, complete hook dependency lists with
  stable device requests/mappers, and a separate layout-zoom utility.
- Binding changes emit from user input handlers, avoiding draft reapplication
  on parent renders. Modal cancellation uses `preventDefault()` with listener
  cleanup; changing cancel/outside-click options takes effect immediately.
- The web workflow now runs `npm run lint` before the production build.

Verification: clean `npm ci` with lifecycle scripts passed, `npm run lint`
passed, `npm run build` passed, and `npm run build-storybook -- --disable-telemetry`
passed. Browser probes against real source modules and a framed protobuf mock
passed 23 App checks plus UI binding/accessibility checks, and 14 additional
hook/draft/modal checks in React StrictMode. They confirmed no fetch loop on
unrelated renders, one reload after unlock, no binding echo on external updates,
and Escape/outside-click behavior. No browser page errors occurred. Independent
source review found no actionable regression in these scoped changes.

Disposable evidence is in `/tmp/zmk-dependency-lint/`; no maintained tests were
added. Existing large-bundle warnings and npm deprecation notices (including
upstream glob 10) remain separate from the zero-advisory result. Firmware,
hardware and device writes were not used. GitHub runner, Vercel deployment and
real-device acceptance remain unverified; no commit, push or deployment.

### Binding editor readability — 2026-10-29

- Separated binding-type search/selection from key/media and modifier controls
  using bordered surfaces, stronger labels, spacing and consistent 44 px fields.
- Key search has its own hint; optional modifiers appear in a labeled grid with
  visible borders, focus outlines and a checkmark plus highlight when selected.
- Controls stack on narrow screens. Selected key/layer context is larger and
  temporary-change guidance is shorter. Binding callbacks, validation, Studio
  transport and explicit Save behavior are unchanged.
- Verified lint and production build, and disposable Chromium source fixtures:
  key search/selection, modifier selection, parameter labels, keyboard layer/footer
  actions, and light/dark layouts at 1440 px and 390 px. Modifier targets are at
  least 44 px tall; fixture pages have no horizontal overflow or page errors.
  Screenshots/logs are under `/tmp/zmk-binding-*` and `/tmp/zmk-readability-probe*`.
  No real device or device writes were used.

### Repository file cleanup — 2026-10-28

Reviewed tracked source, hidden configuration, assets, build/CI/Vercel entrypoints
and Storybook references. Retained the existing working-tree deletion of the
legacy `.devcontainer` (Fedora/Rust/Tauri setup and sibling firmware mount).
Removed eight additional orphaned files, totaling 917,702 bytes:

- `.pre-commit-config.yaml` and `requirements.txt`: optional upstream Python
  hook setup, not installed in this checkout or invoked by npm/CI. The npm
  Prettier package/configuration and CI lint gate remain.
- `public/zmk-mac.png`, `public/zmk-mac-app-icon.webp`, `public/vite.svg`:
  desktop artwork and Vite template logo with no remaining consumers.
- `src/assets/mode.svg`: unused alternative; About retains Mode's PNG logos.
- `src/misc/async.ts`: unused `valueAfter` helper.
- `src/react-extra.d.ts`: unused React CSS custom-property augmentation;
  TypeScript compilation succeeds without it.

Removed obsolete `src/data`/`dist-ssr` ignore entries and the empty Storybook MDX
search pattern. No package, lockfile, protocol, transport or keymap logic changed.
Storybook and its demos, formatter configuration, build/hosting configuration,
LICENSE, NOTICE, upstream changelog and displayed sponsor attribution remain.
The complete HID table is retained as the source of the filtered runtime table;
the documented filter was checked to reproduce the runtime data exactly.
Also removed the ignored `src/data/release-data.json` left by the retired
release-metadata generator (13,542 bytes); no current source/configuration reads
it. Local dependencies, current build output, setup logs and environment-owned
folders were retained.

Verification: all 46 remaining code files are reachable from web, Storybook,
configuration or ambient type entrypoints; 107 relative imports resolve.
`npm run lint`, `npm run build` and the Storybook build passed. Storybook still
contains all 28 entries. Removed public assets are absent from `dist/`, while the
ZMK logo and Inter font remain. Existing bundle-size warnings remain. Browser
production inspection passed app startup, all 14 About sponsor images in light
and dark mode, and NOTICE display, with zero page errors or failed HTTP
responses. It did not exercise USB/BLE or Save. No maintained tests, firmware/device
operations, commits, pushes or deployment were performed.

### Web-only cleanup — 2026-10-28

- Removed Tauri native source, desktop transport adapters, signing configuration
  and dependencies, desktop downloads and release-metadata generation.
- Replaced upstream desktop/release/Netlify workflows with `web-build.yml`:
  Node 22, `npm ci`, `npm run build`, read-only repository permissions; triggered
  by pushes, pull requests or manual dispatch. No release or deployment steps.
- Retained the Studio client/protocol, browser USB/BLE transports, firmware-driven
  layout/layers, UI editing, Storybook demos and Vercel static hosting config.
- Curve E is the primary device; other compatible Studio devices may also use
  the editor. No board-name gate, fixed geometry, layer count
  or serial port was introduced. No firmware changes or real-device writes.
- LICENSE, NOTICE, contributor attribution and upstream acknowledgements remain.
- `run-script-os` is retained because the Studio client requires it during
  postinstall; the core client package and version are unchanged.
- Removed 17 package-lock entries without changing retained package versions.

#### Cleanup verification

- Clean `npm ci` passed with lifecycle scripts enabled. An initial offline
  attempt lacked cached packages; a clean install also caught the Studio
  client's `run-script-os` requirement, which was restored before verification.
- `npm run build` passed without release metadata or build-time network access.
  The existing bundle-size warning remains; no desktop download is emitted.
- Chromium production preview with mocked browser device selectors: USB and
  BLE each requested once after their button was pressed, no download links,
  unsupported-browser guidance visible, and no page errors. No real device used.
- The new workflow YAML parsed locally; GitHub-hosted CI has not run this change.
- ESLint still fails on inherited issues: 83 errors / 20 warnings, versus
  120 errors / 22 warnings at HEAD. No new diagnostic signatures were found.
- Core client lock entry and App connection/RPC/state/Save implementation match
  HEAD. No changes to keyboard/binding/RPC/undo-redo modules, LICENSE or NOTICE.
- No maintained tests added, firmware edits, device writes, commit, push or
  deployment performed. Existing remote workflows change only after a push.

### Earlier audit fixes — 2026-10-28

Implemented all 15 findings from the post-cleanup audit, following the explicit
request to fix them. The earlier cleanup verification above describes that
historical change only. This follow-up intentionally changes application RPC
scheduling, connection lifecycle and Undo/Redo; the Studio client remains
0.0.18 and its schemas, framing, browser transports and firmware are unchanged.

- **F01:** RPC requests serialize per connection and time out after five seconds.
  Abort cancels pending stream operations, releases locks and closes the session;
  an abandoned connection cannot block a new connection's handshake.
- **F02:** Updated Vite to 6.4.5, Storybook packages to 8.6.19 and the React SWC
  plugin to 3.11.0. The Vite/Storybook core advisories identified in the audit
  no longer appear in npm audit. No forced dependency repair was used.
- **F03/F04:** Undo/Redo actions serialize, commit history only after success and
  release the busy state after failure. Reset invalidates pending history work.
- **F05/F06:** Session boundaries clear history, pending state and unlock state.
  Discard/Reset refresh data only after successful responses for the current
  connection. Late responses cannot restore a disconnected session. Pending
  commands also reject mutation callbacks, including non-native drag controls.
- **F07:** Invalid constants/layer parameters show an explicit unselected option,
  instead of displaying a value that has not been applied.
- **F08:** Layer reordering accounts for before/after drop placement and removal
  of the source item.
- **F09:** Binding rejection shows an error, restores the picker to the applied
  binding and leaves history unchanged.
- **F10/F11:** Layer rename is a named button outside the layer list; parameter
  controls have distinct accessible names.
- **F12/F13:** Key labels fall back through long/medium/short names and include
  all eight modifier flags in both visible and accessible binding descriptions.
- **F14:** About and License actions use keyboard-operable buttons.
- **F15:** Physical-layout selection updates geometry and keymap together after
  ACK. Rejection retains the previous layout; Undo also waits for ACK.

#### Verification and remaining limits

- `npm run build` passed with TypeScript and Vite. The existing chunk-size
  warning remains (main JavaScript about 806 kB, gzip 208 kB).
- Storybook production build and development startup passed; the development
  index contained 28 entries. Vite development HTTP/transform checks passed.
- Disposable Web Streams probes passed eight assertions covering RPC timeout,
  retry, serialization, firmware meta errors, abort, response mismatch, stream
  locks and unhandled rejections.
- Disposable Chromium probes using real React/source modules passed Undo/Redo
  concurrency, rejection, reset and StrictMode checks; parameter placeholders,
  modifier labels, keyboard rename/footer activation and layer drag checks.
  Source-derived reorder probes covered all 32 source/target/drop combinations.
- Full App in Chromium StrictMode used a framed protobuf transport fixture:
  failed handshake/retry, rejected/accepted binding, Undo across lock/unlock,
  unsaved status, Save failure/retry, rejected/accepted layout and layout Undo,
  failed Discard/Reset, pending mutation rejection, and late Discard/Reset
  followed by disconnect/reconnect passed. No browser page errors occurred.
- ESLint still exits nonzero: **40 errors / 8 warnings**, down from the audited
  83 / 20. Inherited lint debt remains; this is not a clean-lint claim.
- Fresh npm audit reports **19 package vulnerability entries**: 1 low,
  9 moderate, 8 high and 1 critical, down from 39. Remaining entries include
  protobufjs and transitive development dependencies; exploit reachability has
  not been established. Fixing F02 does not mean all dependencies are secure.
- Independent source review found two gaps in the initial fixes (mutations
  during pending commands and Undo after lock/unlock); both were repaired and
  covered by the final probes. No remaining blocker was found in that review.
- Probe scripts/logs are disposable files under `/tmp/zmk-fix-all/` and
  `/tmp/zmk-*.mjs`/`.cjs`, not maintained tests in the repository.
- No firmware edits, hardware access, device writes, commit, push or deployment.
  Real Curve E USB/BLE, persistent Save, sleep/reconnect, GitHub runner/artifact
  upload and Vercel HTTPS acceptance still require separate verification.

### Historical hosting verification (before web-only cleanup)

Local hosting preparation verified on 2026-10-28 with Node v22.22.2 and npm
10.9.7: the full `npm run build` passed, including the live GitHub metadata
fetch, TypeScript and Vite. `dist/index.html`, `dist/download.html` and the logo
asset were checked. The inherited bundle-size warning remains. This later run
resolved the local build/DNS blocker recorded in the UI iteration below; it is
not a Vercel cloud-build result.

### Initial verification

- `npm ci`: completed against the upstream lockfile, without dependency upgrades.
- `npm run build`: TypeScript and Vite production build passed; static output in `dist/`.
- npm reported 39 dependency vulnerabilities (1 low, 16 moderate, 17 high,
  5 critical). This is an inherited dependency audit result, not an assessment
  of browser exploitability. Review before public deployment; no automatic
  `npm audit fix --force` was applied.
- Vite reported a chunk above 500 kB. No UI changes or device tests performed yet.

### Keymap UI iteration — 2026-10-28

- Keep physical key positions, rotations, binding metadata and layer counts from
  firmware; no Curve E layout or serial port is hard-coded.
- Selected keys use a persistent highlight, hover changes the surface without
  enlarging the key, and keyboard focus has its own outline. Keys expose selection
  and position labels to assistive technology.
- Show the current layer and selected key beside the binding editor. On narrow
  screens, place layout/layer controls above the keyboard. Manual zoom can scroll.
- Search binding types by name, grouped using firmware metadata into keys/media,
  layers and other behaviors. Search key/media names in the existing React Aria
  picker; modifiers and keyboard navigation remain available.
- Show connection/save status, a visible Save label, progress and retryable Save
  errors. Save remains explicit and is disabled while saving or locked.
- Protocol behavior is unchanged: choosing a valid binding sends a temporary
  device change; Save persists changes. This is not an offline editor. No device
  was connected or written during this development session.
- UI copy remains English to match upstream. No new combo/macro/hold-tap editing
  support is claimed.

#### Verification for this iteration

- `npx tsc --noEmit`: passed.
- `npx vite build`: passed using existing local release metadata; the inherited
  chunk-size warning remains.
- Initial `npm run build` attempt: blocked before compilation by DNS failure
  (`EAI_AGAIN` for `api.github.com`) in `generate-data`; the later hosting
  preparation run above passed with network access. Metadata generation was
  not changed.
- ESLint: 120 errors / 22 warnings; the same check on a disposable copy of the
  starting commit reported 121 errors / 22 warnings. No new diagnostic signatures
  were found. Existing lint debt was left outside this UI change.
- Chromium with existing Storybook demos: key focus/Enter, binding-type search
  including no matches, and key/media search (`volume`, five matching options).
  At 150% zoom in a 326 px scroll viewport, the last key could be scrolled into
  view and clicked.
- Chromium with a disposable in-memory RPC mock: key selection, binding change,
  layer switching, unsaved status, Save failure and successful retry; desktop and
  390 px viewport inspected. The mock was removed; no maintained tests or demo
  fixtures were added.
- Real Curve E geometry rendering, OS port permissions, USB/BLE connection,
  persistent device Save and reconnect still require board/browser acceptance.
  Mock success does not establish firmware or BLE reliability.

## Upstream changelog


Former file: `CHANGELOG.md`.

## Changelog

### [0.3.1](https://github.com/zmkfirmware/zmk-studio/compare/v0.3.0...v0.3.1) (2025-01-20)


#### Bug Fixes

* **ci:** Support token auth on release fetch ([#126](https://github.com/zmkfirmware/zmk-studio/issues/126)) ([0662e6d](https://github.com/zmkfirmware/zmk-studio/commit/0662e6d506715232b1cee872f7354435c0cdea16))

### [0.3.0](https://github.com/zmkfirmware/zmk-studio/compare/v0.2.4...v0.3.0) (2025-01-20)


#### Features

* Add Download Page ([#105](https://github.com/zmkfirmware/zmk-studio/issues/105)) ([2b88c5c](https://github.com/zmkfirmware/zmk-studio/commit/2b88c5c6248c42719b404a67c33fa25a133a057a))
* Support MacOS Universal Installer ([c43357e](https://github.com/zmkfirmware/zmk-studio/commit/c43357e3784da10ca4129ac02a20b6159e0a1c3b))
* Support MacOS Universal Installer ([#104](https://github.com/zmkfirmware/zmk-studio/issues/104)) ([c43357e](https://github.com/zmkfirmware/zmk-studio/commit/c43357e3784da10ca4129ac02a20b6159e0a1c3b))


#### Bug Fixes

* app crash when reach last index of undo stack ([#111](https://github.com/zmkfirmware/zmk-studio/issues/111)) ([3370faa](https://github.com/zmkfirmware/zmk-studio/commit/3370faa3c9f6288dda613d35c42a8d30001edff6))

### [0.2.4](https://github.com/zmkfirmware/zmk-studio/compare/v0.2.3...v0.2.4) (2024-11-22)


#### Bug Fixes

* **app:** Tweak webkit dep version for CI builds ([#92](https://github.com/zmkfirmware/zmk-studio/issues/92)) ([5c018bc](https://github.com/zmkfirmware/zmk-studio/commit/5c018bcbc44d0dfb219cab239877a9b1d441c101))

### [0.2.3](https://github.com/zmkfirmware/zmk-studio/compare/v0.2.2...v0.2.3) (2024-11-13)


#### Bug Fixes

* Add link to unlock behavior docs in unlock modal ([#90](https://github.com/zmkfirmware/zmk-studio/issues/90)) ([9d35061](https://github.com/zmkfirmware/zmk-studio/commit/9d35061b30b394b21dd12df6d763cd9daeed355e))
* Remove beta warning from connect modal. ([#88](https://github.com/zmkfirmware/zmk-studio/issues/88)) ([6edb4b0](https://github.com/zmkfirmware/zmk-studio/commit/6edb4b02a104add079ae2f85cfa0d239a54f553b)), closes [#87](https://github.com/zmkfirmware/zmk-studio/issues/87)

### [0.2.2](https://github.com/zmkfirmware/zmk-studio/compare/v0.2.1...v0.2.2) (2024-11-12)


#### Bug Fixes

* **ci:** Bump tauri.conf.json version as well. ([#84](https://github.com/zmkfirmware/zmk-studio/issues/84)) ([435512a](https://github.com/zmkfirmware/zmk-studio/commit/435512a27bd55978e925db95b271fe844befb688))

### [0.2.1](https://github.com/zmkfirmware/zmk-studio/compare/v0.2.0...v0.2.1) (2024-11-12)


#### Bug Fixes

* **ci:** Proper release-please support for Tauri ([#77](https://github.com/zmkfirmware/zmk-studio/issues/77)) ([0902316](https://github.com/zmkfirmware/zmk-studio/commit/0902316fb498d7801d99d4ac021b69ca0b2ee7fd))

### [0.2.0](https://github.com/zmkfirmware/zmk-studio/compare/v0.1.2...v0.2.0) (2024-11-11)


#### Features

* Sort behaviors by label ([#75](https://github.com/zmkfirmware/zmk-studio/issues/75)) ([a996e4e](https://github.com/zmkfirmware/zmk-studio/commit/a996e4efefd9405cbf35f35d3ceaa62b71b0deb9))

### [0.1.2](https://github.com/zmkfirmware/zmk-studio/compare/v0.1.1...v0.1.2) (2024-10-16)


#### Bug Fixes

* Raise and report errors on connect. ([#65](https://github.com/zmkfirmware/zmk-studio/issues/65)) ([957aabe](https://github.com/zmkfirmware/zmk-studio/commit/957aabea1bf9b7316b81e0d9b68580b398f816c2))

### [0.1.1](https://github.com/zmkfirmware/zmk-studio/compare/v0.1.0...v0.1.1) (2024-10-10)


#### Bug Fixes

* Add beta warning to the connect modal. ([#58](https://github.com/zmkfirmware/zmk-studio/issues/58)) ([5152b1d](https://github.com/zmkfirmware/zmk-studio/commit/5152b1d2f795c7647ad77facbd3a1480c56949ce))
* Add ZMK links to the about modal. ([#56](https://github.com/zmkfirmware/zmk-studio/issues/56)) ([3c319b5](https://github.com/zmkfirmware/zmk-studio/commit/3c319b5668279c9f118cf6721b64ce203e882613))

### [0.1.0](https://github.com/zmkfirmware/zmk-studio/compare/v0.0.3...v0.1.0) (2024-10-09)


#### Features

* Add alert on connect failures, bump deps. ([#47](https://github.com/zmkfirmware/zmk-studio/issues/47)) ([997edc9](https://github.com/zmkfirmware/zmk-studio/commit/997edc97754c3e831175d0c065202c61fcf12a3f))
* Detailed save changes response data. ([#49](https://github.com/zmkfirmware/zmk-studio/issues/49)) ([967aff4](https://github.com/zmkfirmware/zmk-studio/commit/967aff48eee504fe0f1a8b22fc36146536c70368))
* Improved key rendering for HID usages. ([#53](https://github.com/zmkfirmware/zmk-studio/issues/53)) ([14bcaa7](https://github.com/zmkfirmware/zmk-studio/commit/14bcaa79781e53e11af7e9c9d50ae7b7999747d0))


#### Bug Fixes

* **app:** Handle manual disconnect for serial transport ([#55](https://github.com/zmkfirmware/zmk-studio/issues/55)) ([3da464f](https://github.com/zmkfirmware/zmk-studio/commit/3da464f892edfe3a459de78b5da862fa938cf3b4))
* Fix Wayland resize/decoration bug. ([#51](https://github.com/zmkfirmware/zmk-studio/issues/51)) ([3ca0679](https://github.com/zmkfirmware/zmk-studio/commit/3ca0679c8238eef02fbfaadd84f712beb2f6735b))

### [0.0.3](https://github.com/zmkfirmware/zmk-studio/compare/v0.0.2...v0.0.3) (2024-10-02)


#### Miscellaneous Chores

* Fixes for prod push for releases. ([#45](https://github.com/zmkfirmware/zmk-studio/issues/45)) ([6e05f49](https://github.com/zmkfirmware/zmk-studio/commit/6e05f49b42343c202b0da2bfa8da01bfebe3c550))

### [0.0.2](https://github.com/zmkfirmware/zmk-studio/compare/v0.0.1...v0.0.2) (2024-10-02)


#### Miscellaneous Chores

* Bump to Tauri v2 release. ([#42](https://github.com/zmkfirmware/zmk-studio/issues/42)) ([57b3274](https://github.com/zmkfirmware/zmk-studio/commit/57b3274688161a3599f96fba5db1cd671620cf0c))
* Fix release-please automation. ([#43](https://github.com/zmkfirmware/zmk-studio/issues/43)) ([1156c47](https://github.com/zmkfirmware/zmk-studio/commit/1156c47fe3c761e2240128b77f5a72d8dfe17efe))

### 0.0.1 (2024-09-30)


#### Features

* Add a few more Consumer overrides. ([2e32100](https://github.com/zmkfirmware/zmk-studio/commit/2e321002843a90d614b7f3b802a44b8cd3a229f5))
* Add a few more HID name overrides. ([30789f6](https://github.com/zmkfirmware/zmk-studio/commit/30789f603b83d8431272c0dac14ceadb1f0105fc))
* Add aboud and license notice modals. ([b9d2692](https://github.com/zmkfirmware/zmk-studio/commit/b9d2692f434740ced2eb40158a2793ec830b6fa7))
* Add disconnect and settings reset UI. ([18b3f22](https://github.com/zmkfirmware/zmk-studio/commit/18b3f22a0bc09223b9bce777da24303b7e276780))
* Add HID label overrides. ([5216e8e](https://github.com/zmkfirmware/zmk-studio/commit/5216e8e9a4557a42e31d499a0453a2462634247d))
* Add HID usage modifier editing. ([14a1578](https://github.com/zmkfirmware/zmk-studio/commit/14a157851569b5940033c8c9031941119d6cdd0b))
* add hover effects to device menu items ([ffd42ee](https://github.com/zmkfirmware/zmk-studio/commit/ffd42eea2eac3ccf5fea92619d236d2932250cb0))
* Add layout rotation support. ([4331681](https://github.com/zmkfirmware/zmk-studio/commit/4331681489e23dd7b7a7cb616876536bb5d2962f))
* Add limits for usages in the list, re-render fixes. ([30f7077](https://github.com/zmkfirmware/zmk-studio/commit/30f707731fe593e6159d15ba1b1316fdf02aa6ea))
* Add names for some keypad key codes ([#34](https://github.com/zmkfirmware/zmk-studio/issues/34)) ([59a6441](https://github.com/zmkfirmware/zmk-studio/commit/59a6441f83ce7857530d62bc666b2652d7706582))
* Add primitive layout picker control. ([e77c09b](https://github.com/zmkfirmware/zmk-studio/commit/e77c09bee86f3baa50f8c8bbfe6c9a1d0628c4b5))
* Add tauri CLI for connecting to serial port. ([86840df](https://github.com/zmkfirmware/zmk-studio/commit/86840dfabb4c743c36a70a4b88f48dbcce9adc92))
* Add UI in connect model when no transports ([9d58e0e](https://github.com/zmkfirmware/zmk-studio/commit/9d58e0e21cbfe0b0781b3b20386bfba1b5b2f068)), closes [#16](https://github.com/zmkfirmware/zmk-studio/issues/16)
* add UI to close about license modals ([01cc93b](https://github.com/zmkfirmware/zmk-studio/commit/01cc93bf630acb71dbb76795da26948ffdb35ed6))
* Add unlock/lock handling. ([6a742e1](https://github.com/zmkfirmware/zmk-studio/commit/6a742e1169c9640619827f097ffb4c76851dea6c))
* Auto-zoom keymap layout ([c98743e](https://github.com/zmkfirmware/zmk-studio/commit/c98743e6a742a568cacf7f908e381956c4299071))
* Basic CI for building apps across platforms. ([2360283](https://github.com/zmkfirmware/zmk-studio/commit/236028364cfc17a75060647cd97f1366285e3214))
* Better detection of proper conn. ([6963c29](https://github.com/zmkfirmware/zmk-studio/commit/6963c299dfbe02fb625b2176ae75bc17adb3127a))
* Better physical layout picker with preview. ([89b38b3](https://github.com/zmkfirmware/zmk-studio/commit/89b38b3ad7e35e7ebddfa962f429e6ba38ff217a))
* Bump client version. ([1b0c8c4](https://github.com/zmkfirmware/zmk-studio/commit/1b0c8c4b9aec2dfbbf4c47e5005c463ac9d8021d))
* Display device name in header. ([d4285a6](https://github.com/zmkfirmware/zmk-studio/commit/d4285a65608e2c283a64133d9d04e3c0e2f3bd22))
* Handle keymap/layout mismatches. ([67bc71a](https://github.com/zmkfirmware/zmk-studio/commit/67bc71abde19679c35297892cce3fe54905cfe77))
* Initial work on skeleton of ZMK Studio UI. ([5a19aa4](https://github.com/zmkfirmware/zmk-studio/commit/5a19aa4a098b76b99954e771120715fc3f50b97c))
* Initial work to reload keymap on layout change. ([fc55232](https://github.com/zmkfirmware/zmk-studio/commit/fc5523214fb99d1dfbef973604361840c590a3f5))
* Layer reordering ([a7bc01d](https://github.com/zmkfirmware/zmk-studio/commit/a7bc01d3ab5321174aafa86c6143f24bb18eaac6))
* More complete disconnect and notif support. ([77062af](https://github.com/zmkfirmware/zmk-studio/commit/77062af5ede8e4e2c28b9e64f5d8206f6f5c1242))
* Move to proper layer IDs. ([44badf1](https://github.com/zmkfirmware/zmk-studio/commit/44badf16fc2eba70b6931919f7f427d781b8fc88))
* Propagate layout selection to the device. ([c2cf65c](https://github.com/zmkfirmware/zmk-studio/commit/c2cf65c35bc3ab36cc57bcddc5842a33f40886eb))
* Properly implement Discard. ([e7a25c0](https://github.com/zmkfirmware/zmk-studio/commit/e7a25c02356d141f988bc9c04d09757c611916c1))
* Release automation using release-please ([f69b015](https://github.com/zmkfirmware/zmk-studio/commit/f69b0151edbc56c95fd0d2e2287e2d8942b2fe79))
* replace edit label prompt with modal ([44acf8c](https://github.com/zmkfirmware/zmk-studio/commit/44acf8c1f5bb8aac8911811fa13cd033be606ba0))
* Show selected key in a physical layout. ([1dc11c8](https://github.com/zmkfirmware/zmk-studio/commit/1dc11c8fb34c8c6fecb8070ed78aea502b078e16))
* Start to incorporate theme colors. ([664d6f3](https://github.com/zmkfirmware/zmk-studio/commit/664d6f3b360e0169cb496871f7e9f87b107a8631))
* Style adjustments ([332d737](https://github.com/zmkfirmware/zmk-studio/commit/332d7374550039a7c6b527ddd10b475f98000d9b))
* Tailwind, prettier, Gorton keys. ([f942781](https://github.com/zmkfirmware/zmk-studio/commit/f942781394954dfad22768929637ac86f36cdcac))
* Ton of layer operations. ([28f2625](https://github.com/zmkfirmware/zmk-studio/commit/28f262557fe457a6eb7d01c1733fb97171a73f27))
* Tons of layout fixes, device selection. ([177f2df](https://github.com/zmkfirmware/zmk-studio/commit/177f2dfe38982c9acba8f08a2737963f460ac1f5))
* Undo/redo, binding updates, save changes. ([47eeb1c](https://github.com/zmkfirmware/zmk-studio/commit/47eeb1caba476868420ca3e0cbf94558e1865a8e))
* Various layout/key render work, theme fixes ([d66d560](https://github.com/zmkfirmware/zmk-studio/commit/d66d560a6c3de41d25502e8f601e63b20cbab38f))
* Windows app/installer signing. ([81a42b5](https://github.com/zmkfirmware/zmk-studio/commit/81a42b5bb91471dfd6a83f5c80cce697097204e2))


#### Bug Fixes

* Add `will-change: transform` to force anti-aliasing. ([899c355](https://github.com/zmkfirmware/zmk-studio/commit/899c3556b8ca5c87434912afbd19d109cd26ac7d))
* Add Info.plist for BT access request on macOS. ([2412e70](https://github.com/zmkfirmware/zmk-studio/commit/2412e70ee14f8beeadc3cfe794f913701f0c7be6))
* **app:** Properly load when BT adapter is off. ([3241568](https://github.com/zmkfirmware/zmk-studio/commit/324156873ae69850c319ccedda613635fcc8c342))
* **app:** Workaround for GNOME/Wayland resize bug. ([153a035](https://github.com/zmkfirmware/zmk-studio/commit/153a0355a0a09e0303ed66f845deae7c94801304))
* BT connections on macOS must explicitly connect. ([adf1d01](https://github.com/zmkfirmware/zmk-studio/commit/adf1d01bffaa265215a8c328f8af084431fef58c))
* Build fixes after tweaks. ([679c5ec](https://github.com/zmkfirmware/zmk-studio/commit/679c5ec3c99a2dd203ca2da61245683b8d3a2e38))
* Build gatt transport on macOS. ([1351d5f](https://github.com/zmkfirmware/zmk-studio/commit/1351d5fa34b941e51ef7e132be0e47449a103d4b))
* Bump tauri deps to use custom IPC encoding. ([c6de9de](https://github.com/zmkfirmware/zmk-studio/commit/c6de9de6b0bf4e585f06ccaf39e56e5156e53db8))
* Bump tauri versions, fix CSP ICP issue. ([ba15adc](https://github.com/zmkfirmware/zmk-studio/commit/ba15adc034efe970f2cc263e8f1bf0b8e2987103))
* Bump to client with Windows fixes. ([ad48405](https://github.com/zmkfirmware/zmk-studio/commit/ad48405ce7f83f5ccbc02d29e6535ebd2da5f698))
* Fix up bluest usage for CoreBluetooth. ([0df090b](https://github.com/zmkfirmware/zmk-studio/commit/0df090b34610b2aeaf03f350b1ac5845b8143e72))
* HID override build fix, more overrides. ([8c1633e](https://github.com/zmkfirmware/zmk-studio/commit/8c1633e3bbf68ca647bd76ea45f509343ac9b233))
* Layout fixes. ([eb1d836](https://github.com/zmkfirmware/zmk-studio/commit/eb1d836499e197f0c7e41d431db5922497ec75c9))
* Layout rotation fixes. ([4e53eaf](https://github.com/zmkfirmware/zmk-studio/commit/4e53eaf452e98526f985120c44c68187528c84bc))
* Minor TS fix. ([d377f6c](https://github.com/zmkfirmware/zmk-studio/commit/d377f6c5f5ac6c8fd3c91d613900a56297bea257))
* Modifier selection sizing fixes. ([d966f9d](https://github.com/zmkfirmware/zmk-studio/commit/d966f9d4b90d3686dd38d618a0f1584810468edf))
* Only force connect to devices on macos. ([c199d58](https://github.com/zmkfirmware/zmk-studio/commit/c199d583b77ceef0c4179191881042a370b3a30c))
* Proper 2-param behavior editing. ([b254dac](https://github.com/zmkfirmware/zmk-studio/commit/b254dac0168c763b21d6c002f1eac3c01c9f69fd))
* Proper disconnect/reconnect of BLE. ([635d7b9](https://github.com/zmkfirmware/zmk-studio/commit/635d7b9b195a1cae039022360ec8e7e0b334b3d2))
* Proper logo and title. ([8df6f1e](https://github.com/zmkfirmware/zmk-studio/commit/8df6f1e1791e867e41672bb3b42ef1ad81fe75c4))
* Proper type for device info RPC response. ([7f02898](https://github.com/zmkfirmware/zmk-studio/commit/7f0289829f3a64854d7a44680dc1a8e1ae2c5f92))
* Properly handle USB serial disconnects. ([3d13643](https://github.com/zmkfirmware/zmk-studio/commit/3d13643971ddf218412e7d51591891141156811d))
* Properly include keyboard page modifiers in the picker. ([cfda89e](https://github.com/zmkfirmware/zmk-studio/commit/cfda89e2ced2030dc7d0f72a8d9b3d041f4da697))
* Reopen the connect/lock modals if closed with esc. ([028c1c9](https://github.com/zmkfirmware/zmk-studio/commit/028c1c96f1627238e0d26421184d06c8d4e3ba53))
* Revert attempts at running tauri in container. ([e00bff4](https://github.com/zmkfirmware/zmk-studio/commit/e00bff4311f377b1dfce83d33dbf249a419eaf68))
* Selection state fixes. ([9b41000](https://github.com/zmkfirmware/zmk-studio/commit/9b41000b5e9e559b83d04fd54a3e00dab964ac45))
* Show selection of first key, binding fixes for no-params behaviors. ([32147a9](https://github.com/zmkfirmware/zmk-studio/commit/32147a90e1f2a748fadac0a3f9e22210015a3e06))
* Tweak macOS app signing for testing. ([6d8ef6c](https://github.com/zmkfirmware/zmk-studio/commit/6d8ef6cb69dab87cf8132547a767b3125bd54b24))
* Typo in a vendor name. ([35d0118](https://github.com/zmkfirmware/zmk-studio/commit/35d0118238930b94a8771108b93d008dac91de8e))
* Undo/redo fixes. ([8b25218](https://github.com/zmkfirmware/zmk-studio/commit/8b252185384b41df2d38823e546c891e80227cf7))


#### Miscellaneous Chores

* Prepare 0.0.1 release ([1a233de](https://github.com/zmkfirmware/zmk-studio/commit/1a233de12cbe6be3be4e9a3ef766a0b1d9aa3ce1))

## DOCS-002 — execution note 01 (2026-12-15)


Former file: `docs/backlog/notes/2026-12-15-DOCS-002-01.md`.

## DOCS-002 — note 01

- Date / status: 2026-12-15 / Done — documentation verified
- Intent and authorization: User asked to adjust all repository documents,
  restructure `docs/`, and rewrite in plain, straightforward English.
  User choices on 2026-12-15: (1) move all history into one archive file,
  (2) flatten `docs/` into few files, (3) shorten `FORK.md` to current
  facts and move dated logs to the archive.
- Requirement / backlog: New item `DOCS-002` in
  [backlog](backlog.md). Documentation only; no source, device or
  deployment acceptance is claimed.
- Files changed / inherited dirty state: Started from a clean tree
  (`git status` clean, `main` in sync with `origin/main`).
- Decision and reason: Keep facts, IDs, links and dated evidence. Move
  records verbatim into `docs/history.md` and record each original path.
  Rewrite only current guidance pages in short, plain English.
- Verification: Relative link and heading-anchor check over all repo
  Markdown passed (217 relative links, before old paths were removed;
  run again after removal). `npm run lint` passed with no errors.
  `npm run build` passed; the existing large-chunk warning remains.
  `git diff --check` run on the final tree.
- Evidence and limits: Documentation verified only. Lint/build prove
  the app still builds; they do not verify device or deployment use.
  No browser, device or deployment verification for this task.
- Follow-up: None. New work starts with a new note section in
  `docs/history.md`.

## CLEAN-001 — note 01

- Date / status: 2026-12-15 / Done — source and build checks
- Intent and authorization: User asked to inspect the repo and clean
  dead or stale files. Delete only files proven unused; list stale
  items that must stay, with the reason.
- Requirement / backlog: New item `CLEAN-001` in [backlog](backlog.md).
  Acceptance: every tracked file is reachable from an entry point or
  used by tooling, or is deleted with no dangling references; current
  (non-history) stale content is fixed or listed; lint, build, link
  check and `git diff --check` pass after cleanup.
- Files changed / inherited dirty state: DOCS-002 changes are still
  uncommitted in the working tree (old docs deleted, flat docs not yet
  tracked). That work is preserved, not redone.
- Decision and reason: Import-graph audit from `index.html`, Storybook
  stories, and tool configs reached every tracked `src/` file. No
  tracked file is dead, so no tracked file was deleted. Deleted only
  ignored leftovers: `setup-build.log` and `setup-install.log`
  (2026-10-28; the build log names the removed `generate-data` script)
  and the regenerable `dist/` build output. Kept on purpose:
  `src/vite-env.d.ts` (TypeScript loads it by glob, not import),
  `package.json` name/version `zmk-studio` 0.3.1 (upstream identity;
  renaming needs a lockfile sync and a version decision), and generic
  `.gitignore` template lines (harmless for any editor).
- Checks: file-reachability audit (all `src/` files reachable; both
  `public/` assets referenced; all `package.json` dependencies named
  in live code or config; no duplicate file contents, symlinks, or
  empty directories); `npm run lint` passed; `npm run build` passed
  (existing chunk-size warning only); Markdown link/anchor check
  passed (142 relative links); `git diff --check` on the final tree.
- Limits: source and build checks only. No browser, device, or
  deployment verification. Unused exports inside live files were out
  of scope (file cleanup only).
- Follow-up: None. Rename the package in `package.json` only as its
  own task with a lockfile update.

## DEPS-001 — note 01

- Date / status: 2026-12-15 / Done — source and build checks
- Intent and authorization: User chose the thorough fix after the
  GitHub Actions check: CI `web-build` fails at `npm audit
  --audit-level=low` (17 vulnerabilities: 15 moderate, 1 high,
  1 critical, local audit 2026-12-15). Fix the findings; do not lower
  the audit gate.
- Requirement / backlog: New item `DEPS-001` in [backlog](backlog.md).
  Acceptance: `npm audit --audit-level=low` passes; `npm run lint`,
  `npm run build`, and Storybook build pass; `npm ci` installs cleanly
  from the updated lockfile. Prefer non-breaking updates in existing
  ranges, then targeted `overrides` with a reason (precedent: the
  `uuid` override). Avoid major upgrades unless no smaller fix works.
- Files changed / inherited dirty state: `package.json` and
  `package-lock.json` are clean at HEAD. Uncommitted DOCS-002 and
  CLEAN-001 documentation changes sit in the working tree and stay.
- Decision and reason: Three steps. (1) `npm audit fix` with no
  breaking changes: 17 vulnerabilities down to 14 moderate (fixed the
  critical `cross-spawn` and high `ws` chains). (2) Upgraded the
  dev-only `@typescript-eslint/parser` and `@typescript-eslint/eslint-plugin`
  7.x to `^8.76.0`, the fixed line audit recommends for the
  `minimatch` chain; ESLint stays on 8.57 with the legacy config and
  lint passes unchanged. (3) Added scoped `overrides` for `glob`
  `^14.0.9` under `@joshwooding/vite-plugin-react-docgen-typescript`
  (Storybook docgen; it uses `globSync`, still present in glob 14)
  and under `rimraf@3` (ESLint 8 cache chain). No Storybook or ESLint
  major upgrade was needed. Known dormant risk: `rimraf@3` calls the
  old callback glob form, which modern glob dropped; the lint command
  runs without `--cache`, so that path is never taken here. Revisit
  with an ESLint 9 migration if ESLint cache is ever enabled.
- Checks: clean `npm ci --no-audit` from the new lockfile;
  `npm audit --audit-level=low` exits 0 with 0 vulnerabilities;
  `npm run lint` exits 0; `npm run build` passes (existing chunk-size
  warning only); Storybook build passes with output to a temp folder
  (this exercises the overridden docgen `glob`); Markdown link check
  and `git diff --check` on the final tree.
- Limits: local checks only until pushed. Remote Actions proof needs
  a push and a new run, then the Dependabot PR can be merged and its
  checks re-run. No device or deployment claim.
- Follow-up: Push these changes, confirm `web-build` is green on
  `main`, then merge Dependabot PR #1 and confirm its checks pass.

## PERF-001 — note 01

- Date / status: 2026-12-15 / Done — source and build checks
- Intent and authorization: User asked to optimize build time, cut
  unneeded testing, and use GitHub Actions features. No gate is
  weakened: audit stays at `--audit-level=low`, lint stays
  `--max-warnings 0`, and build plus Storybook still run on relevant
  changes.
- Requirement / backlog: New item `PERF-001` in [backlog](backlog.md).
  Acceptance: docs/markdown-only pushes trigger no workflow; code
  pushes run check and build jobs in parallel; Storybook runs only
  when source, Storybook, or build-affecting files change; both
  workflow files parse as valid YAML; local step timings recorded.
- Files changed / inherited dirty state: Uncommitted DOCS-002,
  CLEAN-001, and DEPS-001 changes are in the working tree. DEPS-001
  made `npm audit` pass, so CI timing is measured from a green base.
- Decision and reason: Measured first. Last green GitHub run
  (2026-10-28) took 48s: setup 6s, install 9s, audit 1s, lint 1s,
  build 8s, Storybook 11s, upload 3s. Local sequential timing of the
  same commands: 15.7s total, Storybook the largest step (6.4s).
  Changes: (1) `web-build.yml` now has two parallel jobs, `check`
  (audit + lint) and `build` (build + artifact upload), and skips
  docs-only pushes with `paths-ignore` for `docs/**`, `*.md`, and
  issue templates. (2) Storybook moved to its own workflow gated by
  `paths` (source, `.storybook/`, build configs, package files), so
  it runs in parallel on code changes and not at all otherwise.
  (3) Per-job timeout 15m to 10m. Trade-off: setup and install run in
  three runners instead of one, so total runner time rises while
  wall-clock time falls (estimated 48s to about 31s for a code push,
  and zero runs for a docs-only push). Only official, SHA-pinned
  actions are used; no third-party path-filter action.
- Checks: both workflow files parse with the YAML parser in
  `node_modules`; path simulation for seven change sets (docs-only,
  root markdown, issue template, source, lockfile-only, workflow-only,
  docs+source) gave the expected run/skip result for each workflow;
  local timed steps after DEPS-001 all exit 0 (install 3.8s, audit
  0.5s, lint 1.1s, build 3.9s, Storybook 6.4s); Markdown link check
  and `git diff --check` on the final tree.
- Limits: Trigger behavior can only be proven by a real push to
  GitHub; until then it rests on YAML review and pattern simulation
  (approximate glob matching). The estimate uses October runner
  timings; queue delay varies. The `build` job uploads its artifact
  independently, so an artifact can exist while the workflow is red
  from the `check` job. No device or deployment claim.
- Follow-up: Push, watch the first runs, and confirm a docs-only push
  creates no run. Merge Dependabot PR #1 after the push is green.
