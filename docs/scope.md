# Scope

## Product

This repo is a web keymap editor based on ZMK Studio (Apache-2.0). It is
made mainly for Curve E, but other keyboards can use it if:

- the firmware speaks the ZMK Studio protocol, and
- the browser offers a USB or BLE transport that works.

The firmware gives the layout, layers, and behaviors. Do not hard-code
one keyboard model in the interface.

Edits apply to the connected keyboard at once. **Save** keeps them.
Undo, Discard, and Save stay explicit. This is not an offline editor.

## Not in this repo

- Firmware code. That lives in the separate `zmk-curve-e` repo.
- Desktop app downloads. This repo is web only.
- Dongle, ESB, or firmware BLE work.

## Documents

Current pages give instructions. [History](history.md) keeps old
results. An old passing build or audit is not proof that a device works
today.

The [protocol](protocol.md) does the same job as the old system in a
smaller form. Add big structures (release gates, large inventories)
only when real work needs them.
