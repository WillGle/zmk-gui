# Run the editor on your computer

You need Node.js 22 and npm. Run these commands in the repo root:

```sh
npm ci
npm run dev
```

Open the local web address that Vite prints.

## Connect a keyboard

1. Open the editor. The connection dialog is the first screen.
2. Pick USB or BLE. Your browser must support the transport you pick.
   The browser and the operating system may ask for permission.
3. Choose your device and unlock it if the editor asks.
4. The layout, layers, and bindings come from the keyboard firmware.

Localhost counts as a secure site for Web Serial. Do not connect a real
device just to test documentation.

## Save changes

- An edit changes the connected keyboard at once, but only for now.
- Press **Save** to keep the change.
- This editor does not work offline. A preview is not a saved keymap.

To check code without a keyboard, see [verification](verification.md).
For hosting and fork details, see [FORK.md](../FORK.md).
