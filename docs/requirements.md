# Requirements

This page is a summary, not a full product spec. It does not sign off a
real keyboard.

## Product boundaries

| ID | Rule | Source |
| --- | --- | --- |
| SCOPE-01 | Web editor based on ZMK Studio. Firmware gives layouts, layers, and behaviors. It is not only for Curve E. | `src/keyboard/Keyboard.tsx`, [FORK.md](../FORK.md) |
| SCOPE-02 | Use the existing Studio USB/BLE transports in a supported browser. Firmware and CE dongle work are out of scope. | `src/ConnectModal.tsx`, [FORK.md](../FORK.md) |
| SAVE-01 | A valid edit changes the device for now. **Save** keeps it. This is not an offline editor. | `src/App.tsx`, `src/keyboard/Keyboard.tsx` |

These rules describe the current product. They are not new device test
results.

## Sprint 001 UI requirements

The user reported two problems: the keyboard changed size while editing
a binding, and modifier labels were hard to read. The full audit is in
[history](history.md#ui-audit-001--original-ui-audit).

| ID | Requirement | Work item |
| --- | --- | --- |
| UI-REQ-01 | A 1U key shows its heading and binding label with no overlap. The full binding stays available. | UI-01 |
| UI-REQ-02 | The binding editor stays readable and reachable on short and narrow screens. Picking a key or binding type does not change the scale. | UI-02 |
| UI-REQ-03 | Auto scale fits the visible area with no blank scroll space. Manual zoom can still reach edge keys. | UI-03 |
| UI-REQ-04 | Status and error messages do not resize the keyboard or the editor. | UI-04 |

Status: UI-REQ-01 to UI-REQ-04 are done and checked with local browser
fixtures. See the
[combined verification record](history.md#sprint-001--execution-and-combined-verification-note-02).

The accepted design uses short modifier labels with full text on hover,
separate heading and binding areas, a minimum 18rem editor region,
scrolling on short screens, space for focus outlines, and reserved
space for status and errors. Five screen sizes and seven zoom levels
were checked.

Real keyboard, real transport, and deployed-site checks are separate.
They have not been signed off here.

Current status lives in [backlog](backlog.md). To change a requirement,
keep its ID, add a note in [history](history.md), and add a ledger line.
