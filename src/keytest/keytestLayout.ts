export type KeyTestLayoutSize = "100" | "80" | "60";
export type KeyTestStyle = "win" | "mac";
export type KeyTestType = "desktop" | "laptop";

export interface KeyTestKeyDef {
  code: string;
  label: string;
  sub?: string;
  units: number;
  group?: "nav" | "numpad" | "mouse";
  tall?: boolean;
  winLabel?: string;
  macLabel?: string;
}

export type KeyTestRowItem =
  | { kind: "key"; key: KeyTestKeyDef }
  | { kind: "spacer"; px?: number; units?: number; group?: "nav" | "numpad" }
  | { kind: "empty"; units: number; group?: "nav" | "numpad" };

export interface KeyTestRow {
  id: string;
  items: KeyTestRowItem[];
}

const key = (
  code: string,
  label: string,
  units = 1,
  extra: Partial<KeyTestKeyDef> = {}
): KeyTestRowItem => ({ kind: "key", key: { code, label, units, ...extra } });

const spacer = (px = 25, group?: "nav" | "numpad"): KeyTestRowItem => ({
  kind: "spacer",
  px,
  group,
});

const spacerUnits = (units: number): KeyTestRowItem => ({
  kind: "spacer",
  units,
});

const empty = (
  units: number,
  group?: "nav" | "numpad"
): KeyTestRowItem => ({ kind: "empty", units, group });

const BASE_ROWS: KeyTestRow[] = [
  {
    id: "row1",
    items: [
      key("Escape", "Esc"),
      spacer(10),
      spacer(25),
      key("F1", "F1"),
      key("F2", "F2"),
      key("F3", "F3"),
      key("F4", "F4"),
      spacer(10),
      spacer(10),
      key("F5", "F5"),
      key("F6", "F6"),
      key("F7", "F7"),
      key("F8", "F8"),
      spacer(10),
      spacer(10),
      key("F9", "F9"),
      key("F10", "F10"),
      key("F11", "F11"),
      key("F12", "F12"),
      spacer(25),
      key("PrintScreen", "PrtSc", 1, { group: "nav" }),
      key("ScrollLock", "ScrLk", 1, { group: "nav" }),
      key("Pause", "Pause", 1, { group: "nav" }),
    ],
  },
  {
    id: "row2",
    items: [
      key("Backquote", "`", 1, { sub: "~" }),
      key("Digit1", "1", 1, { sub: "!" }),
      key("Digit2", "2", 1, { sub: "@" }),
      key("Digit3", "3", 1, { sub: "#" }),
      key("Digit4", "4", 1, { sub: "$" }),
      key("Digit5", "5", 1, { sub: "%" }),
      key("Digit6", "6", 1, { sub: "^" }),
      key("Digit7", "7", 1, { sub: "&" }),
      key("Digit8", "8", 1, { sub: "*" }),
      key("Digit9", "9", 1, { sub: "(" }),
      key("Digit0", "0", 1, { sub: ")" }),
      key("Minus", "-", 1, { sub: "_" }),
      key("Equal", "=", 1, { sub: "+" }),
      key("Backspace", "Backspace", 2),
      spacer(25),
      key("Insert", "Ins", 1, { group: "nav" }),
      key("Home", "Home", 1, { group: "nav" }),
      key("PageUp", "PgUp", 1, { group: "nav" }),
      spacer(25, "numpad"),
      key("NumLock", "Num", 1, { group: "numpad" }),
      key("NumpadDivide", "/", 1, { group: "numpad" }),
      key("NumpadMultiply", "*", 1, { group: "numpad" }),
      key("NumpadSubtract", "-", 1, { group: "numpad" }),
    ],
  },
  {
    id: "row3",
    items: [
      key("Tab", "Tab", 1.5),
      key("KeyQ", "Q"),
      key("KeyW", "W"),
      key("KeyE", "E"),
      key("KeyR", "R"),
      key("KeyT", "T"),
      key("KeyY", "Y"),
      key("KeyU", "U"),
      key("KeyI", "I"),
      key("KeyO", "O"),
      key("KeyP", "P"),
      key("BracketLeft", "[", 1, { sub: "{" }),
      key("BracketRight", "]", 1, { sub: "}" }),
      key("Backslash", "\\", 1.5, { sub: "|" }),
      spacer(25),
      key("Delete", "Del", 1, { group: "nav" }),
      key("End", "End", 1, { group: "nav" }),
      key("PageDown", "PgDn", 1, { group: "nav" }),
      spacer(25, "numpad"),
      key("Numpad7", "7", 1, { group: "numpad" }),
      key("Numpad8", "8", 1, { group: "numpad" }),
      key("Numpad9", "9", 1, { group: "numpad" }),
      key("NumpadAdd", "+", 1, { group: "numpad", tall: true }),
    ],
  },
  {
    id: "row4",
    items: [
      key("CapsLock", "Caps", 1.75),
      key("KeyA", "A"),
      key("KeyS", "S"),
      key("KeyD", "D"),
      key("KeyF", "F"),
      key("KeyG", "G"),
      key("KeyH", "H"),
      key("KeyJ", "J"),
      key("KeyK", "K"),
      key("KeyL", "L"),
      key("Semicolon", ";", 1, { sub: ":" }),
      key("Quote", "'", 1, { sub: '"' }),
      key("Enter", "Enter", 2.25),
      spacer(25),
      empty(1, "nav"),
      empty(1, "nav"),
      empty(1, "nav"),
      spacer(25, "numpad"),
      key("Numpad4", "4", 1, { group: "numpad" }),
      key("Numpad5", "5", 1, { group: "numpad" }),
      key("Numpad6", "6", 1, { group: "numpad" }),
      empty(0, "numpad"),
    ],
  },
  {
    id: "row5",
    items: [
      key("ShiftLeft", "Shift", 2.25),
      key("KeyZ", "Z"),
      key("KeyX", "X"),
      key("KeyC", "C"),
      key("KeyV", "V"),
      key("KeyB", "B"),
      key("KeyN", "N"),
      key("KeyM", "M"),
      key("Comma", ",", 1, { sub: "<" }),
      key("Period", ".", 1, { sub: ">" }),
      key("Slash", "/", 1, { sub: "?" }),
      key("ShiftRight", "Shift", 2.75),
      spacer(25),
      empty(1, "nav"),
      key("ArrowUp", "↑", 1, { group: "nav" }),
      empty(1, "nav"),
      spacer(25, "numpad"),
      key("Numpad1", "1", 1, { group: "numpad" }),
      key("Numpad2", "2", 1, { group: "numpad" }),
      key("Numpad3", "3", 1, { group: "numpad" }),
      key("NumpadEnter", "Ent", 1, { group: "numpad", tall: true }),
    ],
  },
  {
    id: "row6",
    items: [
      key("ControlLeft", "Ctrl", 1.25),
      key("MetaLeft", "Win", 1.25, { winLabel: "Win", macLabel: "Cmd" }),
      key("AltLeft", "Alt", 1.25, { winLabel: "Alt", macLabel: "Opt" }),
      key("Space", "", 6.25),
      key("AltRight", "Alt", 1.25, { winLabel: "Alt", macLabel: "Opt" }),
      key("MetaRight", "Win", 1.25, { winLabel: "Win", macLabel: "Cmd" }),
      key("ContextMenu", "Menu", 1.25),
      key("ControlRight", "Ctrl", 1.25),
      spacer(25),
      key("ArrowLeft", "←", 1, { group: "nav" }),
      key("ArrowDown", "↓", 1, { group: "nav" }),
      key("ArrowRight", "→", 1, { group: "nav" }),
      spacer(25, "numpad"),
      key("Numpad0", "0", 2, { group: "numpad" }),
      key("NumpadDecimal", ".", 1, { group: "numpad" }),
      empty(0, "numpad"),
    ],
  },
  {
    id: "row7-mouse",
    items: [
      spacerUnits(6.25),
      spacerUnits(2.75),
      spacerUnits(2.75),
      spacerUnits(2.75),
      spacerUnits(2.75),
      spacerUnits(2.75),
      spacerUnits(2.75),
      spacerUnits(2.75),
      spacer(10),
      key("Mouse0", "Left Click", 2.25, { group: "mouse" }),
      key("Mouse1", "Middle Click", 2.25, { group: "mouse" }),
      key("Mouse2", "Right Click", 2.25, { group: "mouse" }),
    ],
  },
];

const itemGroup = (item: KeyTestRowItem) =>
  item.kind === "key" ? item.key.group : item.group;

export const buildKeyTestRows = ({
  layout,
  type,
}: {
  layout: KeyTestLayoutSize;
  type: KeyTestType;
}): KeyTestRow[] => {
  const effectiveLayout = type === "laptop" ? "100" : layout;

  return BASE_ROWS.filter((row) => {
    if (row.id === "row7-mouse") return type === "laptop";
    if (effectiveLayout === "60" && row.id === "row1") return false;
    return true;
  }).map((row) => ({
    id: row.id,
    items: row.items.filter((item) => {
      const group = itemGroup(item);
      if (type === "laptop" && group === "numpad") return false;
      if (effectiveLayout === "60") {
        if (group === "nav" || group === "numpad") return false;
        if (item.kind === "spacer") return false;
      }
      if (effectiveLayout === "80" && group === "numpad") return false;
      return true;
    }),
  }));
};

export const keyTestKeyLabel = (def: KeyTestKeyDef, style: KeyTestStyle) =>
  style === "mac" ? def.macLabel ?? def.label : def.winLabel ?? def.label;

export const collectKeyTestCodes = (rows: KeyTestRow[]): string[] =>
  rows.flatMap((row) =>
    row.items.flatMap((item) =>
      item.kind === "key" ? [item.key.code] : []
    )
  );

const FALLBACK_LABELS: Record<string, string> = {
  AudioVolumeUp: "Vol+",
  AudioVolumeDown: "Vol-",
  AudioVolumeMute: "Mute",
  MediaPlayPause: "Play/Pause",
  MediaTrackNext: "Next",
  MediaTrackPrevious: "Prev",
  WakeUp: "Wake",
  Power: "Power",
  Fn: "Fn",
  Hyper: "Hyper",
  Super: "Super",
  Turbo: "Turbo",
  Abort: "Abort",
  Help: "Help",
  PrintScreen: "PrtSc",
  Select: "Select",
  Open: "Open",
  Find: "Find",
  Props: "Props",
};

export const labelForKeyCode = (
  code: string,
  eventKey: string | undefined,
  rowsByCode: Map<string, KeyTestKeyDef>,
  style: KeyTestStyle
): string => {
  if (code === "Space") return "Space";
  const def = rowsByCode.get(code);
  if (def) return keyTestKeyLabel(def, style) || code;
  if (FALLBACK_LABELS[code]) return FALLBACK_LABELS[code];
  if (eventKey && eventKey.length === 1) return eventKey.toUpperCase();
  if (eventKey && eventKey !== "Unidentified") return eventKey;
  return `Unknown(${code})`;
};
