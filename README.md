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
