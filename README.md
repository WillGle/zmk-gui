# ZMK Editor

A website for changing the keymap on a ZMK keyboard. It is based on
ZMK Studio (Apache-2.0). It works with any keyboard whose firmware
speaks the ZMK Studio protocol, in a browser that supports USB or
Bluetooth.

The keyboard itself holds the layout, the layers, and the bindings.
Changes apply to the keyboard right away. Press **Save** to keep them
after a restart.

## Run it locally

You need Node.js 22 and npm:

```sh
npm ci
npm run dev
```

Open the address Vite prints. Then choose your keyboard (USB or BLE).
USB needs Chrome or Edge, on a secure site (HTTPS or localhost), and
permission from the operating system to use the serial device.

To build the finished site, run `npm run build`. The files go to
`dist/`. `vercel.json` has the same build settings for Vercel
(Node 22, root directory).

This repo is a website only. There is no desktop app to download.

## What it does

- **Edit bindings live**, over USB (Web Serial) or Bluetooth
  (Web Bluetooth on Linux). You can assign any behavior the firmware
  reports: key presses, hold-tap and mod-tap, layer-tap, sticky keys
  and layers, tap dance, caps word, key repeat, mouse keys, output
  and Bluetooth switching, RGB and backlight toggles, reset and
  bootloader, Studio unlock, and macros defined in devicetree. Keys
  and media keys are picked from tile lists, grouped into sections you
  can move through.
- **Layers:** add, rename, and remove layers, and drag them to reorder.
  New layers come from the reserved layers declared in devicetree.
- **Physical layouts:** switch between the layouts defined in the
  firmware.
- **Save, Discard, Undo, Redo:** Save keeps your edits. Discard goes
  back to the last saved keymap.
- **Save and load a keymap file:** download the current keymap (layers,
  names, bindings, layout) as a JSON backup, and import one later.
  Bindings are matched back by name. If importing fails, nothing
  changes. A loaded keymap stays unsaved until you press Save.
- **Themes:** Auto (follows your system), Light, Dark, Nord, Solarized
  Light, Gruvbox Dark, Dracula, and Catppuccin. Your choice is
  remembered on this device.
- **Key tester** (`#/keytest`): test every key in the browser, no
  keyboard connection needed. It shows which keys you have pressed,
  counts presses, spots key chatter (a key bouncing between pressed
  and not pressed), shows rollover stats, and draws a performance
  chart.

Checked against the ZMK documentation and the ZMK Studio capability
list, the editor covers everything the current Studio protocol
exposes.

QMK/VIA/Vial support was tried earlier and is parked (see the git
history before it was removed). This repo focuses on ZMK.
