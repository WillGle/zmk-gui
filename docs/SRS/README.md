# Requirements and acceptance

Status: Current scope summary with Sprint 001 UI criteria implemented and
verified locally. This is not complete-product SRS or physical-device signoff.

## Existing product boundary

Derived from [README](../../README.md), [FORK.md](../../FORK.md) and current source.

| ID | Boundary | Source |
| --- | --- | --- |
| SCOPE-01 | Web editor based on ZMK Studio; firmware supplies layouts, layers and behaviors; not restricted to Curve E | `src/keyboard/Keyboard.tsx`, `FORK.md` |
| SCOPE-02 | Use existing supported-browser Studio USB/BLE transports; firmware and dongle/ESB work are outside this repository | `src/ConnectModal.tsx`, `FORK.md` |
| SAVE-01 | Valid binding changes are temporary device changes; explicit Save persists them. This is not an offline editor | `src/App.tsx`, `src/keyboard/Keyboard.tsx` |

These are documented existing boundaries, not newly verified real-device results.

## Sprint 001 UI acceptance

The user requested stable keyboard scale during binding editing and reported
unreadable modifier labels. Detailed original acceptance cases are preserved
in the [audit](../backlog/notes/2026-11-06-UI-AUDIT-001-01.md).

| ID | Condition | Work item |
| --- | --- | --- |
| UI-REQ-01 | A 1U key contains its heading and binding label without overlap; full binding remains available | UI-01 |
| UI-REQ-02 | Binding editing remains readable and reachable on narrow/short screens; selecting a key or binding type preserves scale | UI-02 |
| UI-REQ-03 | Auto fits the content area without blank scrollable overflow; manual zoom keeps edge keys reachable | UI-03 |
| UI-REQ-04 | Status and error messages leave keyboard scale and the selected-key editor stable and usable | UI-04 |

The user authorized clearing Sprint 001 on 2026-11-06. UI-REQ-01–04 are now
implemented and verified within the [local browser-fixture acceptance record](../backlog/notes/2026-11-06-SPRINT-001-02.md).
The accepted local design uses compact modifier labels with full tooltips,
separate heading/binding areas, a minimum 18rem editor region, workspace scrolling
on short screens, scaled geometry/focus gutters and reserved status/error space.
The five audited viewport sizes and seven manual zoom choices have fresh evidence.
Physical keyboard, transport and deployed-browser acceptance are separate.

Current work status lives only in the [backlog](../backlog/README.md). Requirement
changes retain their IDs and are recorded in a new execution note and the
[ledger](srs.log). The original audit/planning notes remain historical records.
