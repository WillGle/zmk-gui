# Code map

| Path | What it does |
| --- | --- |
| `src/App.tsx` | App shell: connect, session, undo/redo, Save and Discard |
| `src/ConnectModal.tsx` | Connection dialog |
| `src/keyboard/Keyboard.tsx` | Layouts, layers, selected key, binding editor |
| `src/keyboard/PhysicalLayout.tsx` | Key shapes; Auto and manual scale |
| `src/keyboard/Key.tsx`, `HidUsageLabel.tsx` | Keycap look and binding label |
| `src/behaviors/` | Behavior and parameter pickers, driven by firmware data |
| `src/rpc/` | Device data, lock state, and device requests |
| `src/hid-usages.ts` | HID key labels and modifier names |
| `.storybook/`, `src/**/*.stories.*` | Component demos |
| `vercel.json` | Static site settings for Vercel |

## Commands

From `package.json`:

- `npm run dev` — run the editor here
- `npm run lint` — check code style and errors
- `npm run build` — build the site to `dist/`
- `npm run preview` — preview the built site
- `npm run storybook` — run component demos
- `npm run build-storybook` — build demos to check they still work

Stack: React, TypeScript, Vite, Tailwind, React Aria, and
`@zmkfirmware/zmk-studio-ts-client`.

This page says which file owns what. It does not prove the app or a
keyboard works. See [scope](scope.md) and [FORK.md](../FORK.md).
