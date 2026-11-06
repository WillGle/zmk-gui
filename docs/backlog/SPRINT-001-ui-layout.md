# Sprint 001 — stable keyboard layout and readable bindings

Status authority: [current backlog](README.md). Execution complete; local browser-fixture acceptance.

**Goal:** keep keycap labels readable and keyboard scale stable while editing
bindings, including short and narrow screens.

**Approach:** retain existing React components, metadata-driven bindings and
Studio behavior. Correct keycap content bounds, panel allocation and scaled
geometry within their current owners; add no dependencies or maintained tests.

**Requirements:** [UI-REQ-01–04](../SRS/README.md).
**Evidence:** [UI-AUDIT-001](notes/2026-11-06-UI-AUDIT-001-01.md).
**Planning record:** [SPRINT-001 note 01](notes/2026-11-06-SPRINT-001-01.md).

The original sprint was planning-only. The user subsequently authorized clearing
all tasks; [execution note 02](notes/2026-11-06-SPRINT-001-02.md) records repairs,
verification and review. No device writes or deployment were performed.

## Tasks and order

Task status is maintained in the backlog, not duplicated here. Execute in the
order below. Each repair starts with reproducing its audit case, creates a new
execution note, and ends with the item's focused verification and documentation.
Preserve the inherited partial `Keyboard.tsx` change and unrelated working state.

### UI-01 — contain keycap labels

Files: `src/keyboard/Key.tsx`, `src/keyboard/HidUsageLabel.tsx`; adjust
`src/hid-usages.ts` only if compact display labels require it. Keep full tooltip
and accessible binding descriptions; do not change HID encoding or semantics.

- [x] Reproduce Shift plus a fixed modifier in a 1U key; record baseline bounds.
- [x] Reserve distinct space for heading and binding; choose compact modifier
  notation and bounded wrapping without hiding the complete binding from users.
- [x] Verify ordinary keys, Shift, several modifiers and long media labels at
  Auto and manual zoom. Text must stay inside its key and clear of its heading
  and neighboring keys. Record chosen notation and full-label access.

### UI-02 — preserve usable keyboard and binding regions

File: `src/keyboard/Keyboard.tsx`. Treat the prior 40% row as partial work,
not the accepted final layout. Preserve existing selection and RPC handlers.

- [x] Reproduce editor collapse at 844×390 and 320×568 using the complete shell.
- [x] Define the short-screen layout so binding inputs remain readable and
  reachable; keep long editor content scrolling within a deliberate region.
- [x] Verify empty selection, selecting keys repeatedly and switching between
  zero-, one- and two-parameter behaviors. On each unchanged viewport, these
  actions must preserve keyboard scale. Check many layers and long layer names.

### UI-03 — align Auto scale and layout footprint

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

### UI-04 — stabilize status and error presentation

Files: `src/App.tsx`, `src/keyboard/Keyboard.tsx`; change `src/AppHeader.tsx`
only if status wrapping requires it. Depends on UI-02 and UI-03. Preserve error
messages, retry, pending/disabled states and explicit Save/Discard behavior.

- [x] Reproduce scale changes with an application error banner in landscape;
  separately exercise long sidebar error text and header status changes.
- [x] Bound status/sidebar layout so messages remain readable without changing
  the keyboard workspace dimensions during ordinary editing.
- [x] Verify saving, saved, failure and retry with short and long messages.
  Preserve scale, selected key, usable editor controls and keyboard focus.

### S01-VERIFY — combined verification and closure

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

## Closure

All five tasks require linked passing evidence. Build success alone is
insufficient. A blocked or unverified acceptance case stays open. Sprint closure
must state its scope (for example, local browser fixtures); it must not imply
physical keyboard, transport, firmware, deployment or whole-product acceptance.

Excluded: firmware changes, transport redesign, new binding types, general UI
redesign, unrelated refactoring and a new maintained test framework.

Final result: UI-01–04 and S01-VERIFY are complete within local browser-fixture
scope. See [execution note 02](notes/2026-11-06-SPRINT-001-02.md) for the full
verification matrix and limits. The original planning/audit records are preserved.
