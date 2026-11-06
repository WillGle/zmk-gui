# Run the editor locally

Status: Current. Prerequisites: Node.js 22 and npm, matching the fork's documented
development/hosting baseline. Start in the repository root.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. The connection dialog is the initial
screen. To continue with hardware, use a browser supporting the chosen Studio
transport and firmware exposing compatible Studio capabilities. USB selection
requires browser permission and OS serial permissions. Localhost is a secure
context for Web Serial. Do not select a device merely to verify documentation.

Once connected and unlocked, inspect the firmware-provided layout and layers.
Binding edits affect the device temporarily; Save persists them. For checks that
do not require hardware, continue with [verification](../how-to/verification.md).
See [FORK.md](../../FORK.md) for hosting and transport details.
