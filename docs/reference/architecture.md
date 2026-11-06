# Architecture and command reference

Status: Current — source inventory checked 2026-11-06.

| Path | Responsibility |
| --- | --- |
| `src/App.tsx` | Connection/session shell, undo/redo, explicit Save and Discard |
| `src/keyboard/Keyboard.tsx` | Device layouts, layers, selected key and binding editor |
| `src/keyboard/PhysicalLayout.tsx` | Key geometry and Auto/manual scale |
| `src/keyboard/Key.tsx`, `HidUsageLabel.tsx` | Keycap appearance and binding label |
| `src/behaviors/` | Metadata-driven behavior and parameter pickers |
| `src/rpc/` | Device data, connection/lock context and RPC handling |
| `src/hid-usages.ts` | HID usage labels and modifier display |
| `.storybook/`, `src/**/*.stories.*` | Component demonstrations |
| `vercel.json` | Static Vite hosting configuration |

Commands from `package.json`: `npm run dev`, `npm run lint`, `npm run build`,
`npm run preview`, `npm run storybook`, `npm run build-storybook`.
Production output is `dist/`. Runtime stack: React, TypeScript, Vite, Tailwind,
React Aria and `@zmkfirmware/zmk-studio-ts-client`.

This inventory describes source ownership, not runtime or hardware acceptance.
See [scope](../explanation/scope.md) and [fork setup](../../FORK.md).
