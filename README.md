# Curve E Keymap Editor

A web keymap editor based on ZMK Studio (Apache-2.0). It is made mainly
for Curve E. Other keyboards work too, if the firmware speaks the ZMK
Studio protocol and the browser supports USB or BLE.

The keyboard firmware gives the layout, layers, and bindings. Edits
apply at once; press **Save** to keep them.

## Run locally

You need Node.js 22 and npm:

```sh
npm ci
npm run dev
```

Open the local web address Vite prints, then pick your keyboard in the
editor (USB or BLE). USB needs a supported browser (Chrome or Edge) on
a secure site: HTTPS or localhost.

To build the static site, run `npm run build`; the output goes to
`dist/`. `vercel.json` carries the same build settings for Vercel
hosting (Node 22, root directory).

This repo is web only. There is no desktop download.

## Features

ZMK editor (the main surface):

- Live binding editing over USB (Web Serial) or BLE (Linux web), for any
  keyboard whose firmware speaks the ZMK Studio protocol: assign any
  predefined or user-defined behavior the firmware reports (key press,
  hold-tap/mod-tap, layer-tap, sticky keys/layers, tap dance, caps word,
  key repeat, mouse emulation, output/Bluetooth selection, RGB and
  backlight toggle behaviors, reset/bootloader, studio unlock, macros
  defined in devicetree, …) with a tile-based key/media picker grouped
  into navigable sections, plus layer and constant parameter tiles.
- Layers: add (from devicetree-declared reserved layers), rename,
  remove, and drag to reorder — with icon actions in the Layers header.
- Physical layouts: switch between the layouts defined in firmware.
- Save to keep edits, Discard to restore the last saved keymap, and
  explicit Undo/Redo.
- Save + Load in the editor header: download the active keymap (layers,
  names, bindings, layout) as a versioned JSON backup (`zmk-gui-keymap`)
  and import it back, with behavior remapping by display name and
  rollback on failure. Loaded bindings stay unsaved until you press Save.
- Themes: Auto (system), Light, Dark, Nord, Solarized Light, Gruvbox
  Dark, Dracula, and Catppuccin, persisted across visits.
- Keytest (`#/keytest`): a full-size keyboard tester in the browser —
  press highlighting, tested-key counts, chatter detection, rollover
  stats, and a performance chart. No device connection needed.

Checked against the ZMK docs feature table and the ZMK Studio
capabilities list, the editor covers everything the current Studio
protocol exposes. Features that remain devicetree/compiler work rather
than live GUI editing (the Studio protocol has no requests for them):
defining macros, combos, conditional layers, encoder assignments,
mod-morph and tap-dance *definitions* (assigning instances is
supported), input processors, and lighting *settings* (assigning
&rgb_ug/&bl toggle behaviors is supported). Firmware-level features
(wireless split, multi-device BLE, low-power modes, battery, displays)
are handled by the firmware/OS, not the editor.

QMK/VIA/Vial support was prototyped and is parked (see git history
before the removal commit); this repo focuses on ZMK only.
