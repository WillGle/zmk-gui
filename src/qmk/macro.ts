import {
  BASIC_KEYCODES,
  basicKeycodeLabel,
  parseKeycodeInput,
} from "./keycodes";

// QMK/Vial macro action model + (de)serialization.
//
// Wire format (per macro, macros are NUL-separated in one buffer):
// - v1 (classic VIA): [tap=1|down=2|up=3, kc] pairs; other bytes are text.
// - v2 (Vial protocol >= 2): 0x01 prefix, then action byte:
//   1/2/3 = tap/down/up with 1-byte keycode, 4 = delay (2 bytes:
//   (b0-1) + (b1-1)*255), 5/6/7 = extended tap/down/up with u16 LE keycode.

export type MacroAction =
  | { type: "text"; text: string }
  | { type: "tap" | "down" | "up"; keycode: number }
  | { type: "delay"; ms: number };

const TAP = 1;
const DOWN = 2;
const UP = 3;
const DELAY = 4;

export const serializeMacro = (
  actions: readonly MacroAction[],
  advanced: boolean
): Uint8Array => {
  const bytes: number[] = [];
  const encoder = new TextEncoder();
  for (const action of actions) {
    if (action.type === "text") {
      bytes.push(...encoder.encode(action.text));
    } else if (action.type === "delay") {
      if (!advanced) continue;
      const ms = Math.max(0, Math.min(65024, Math.round(action.ms)));
      bytes.push(0x01, DELAY, (ms % 255) + 1, Math.floor(ms / 255) + 1);
    } else {
      const code = { tap: TAP, down: DOWN, up: UP }[action.type];
      if (advanced && action.keycode > 0xff) {
        bytes.push(
          0x01,
          code + 4,
          action.keycode & 0xff,
          (action.keycode >> 8) & 0xff
        );
      } else {
        if (action.keycode > 0xff) {
          throw new Error(
            `Keycode 0x${action.keycode.toString(16)} needs Vial protocol 2+ for macros.`
          );
        }
        if (advanced) bytes.push(0x01);
        bytes.push(code, action.keycode);
      }
    }
  }
  return new Uint8Array(bytes);
};

export const serializeMacros = (
  macros: readonly (readonly MacroAction[])[],
  advanced: boolean
): Uint8Array => {
  const chunks = macros.map((m) => serializeMacro(m, advanced));
  const total =
    chunks.reduce((sum, c) => sum + c.length, 0) + chunks.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
    out[offset++] = 0;
  }
  return out;
};

export const decodeMacro = (
  bytes: Uint8Array,
  advanced: boolean
): MacroAction[] => {
  const actions: MacroAction[] = [];
  let text = "";
  const flushText = () => {
    if (text) {
      actions.push({ type: "text", text });
      text = "";
    }
  };
  const pushKey = (kind: "tap" | "down" | "up", keycode: number) => {
    flushText();
    actions.push({ type: kind, keycode });
  };

  let i = 0;
  while (i < bytes.length) {
    if (advanced && bytes[i] === 0x01) {
      const act = bytes[i + 1] ?? 0;
      if (act >= 1 && act <= 3 && i + 2 < bytes.length) {
        pushKey(["tap", "down", "up"][act - 1] as "tap", bytes[i + 2]);
        i += 3;
      } else if (act >= 5 && act <= 7 && i + 3 < bytes.length) {
        let kc = (bytes[i + 2] ?? 0) | ((bytes[i + 3] ?? 0) << 8);
        if (kc > 0xff00) kc = (kc & 0xff) << 8;
        pushKey(["tap", "down", "up"][act - 5] as "tap", kc);
        i += 4;
      } else if (act === 4 && i + 3 < bytes.length) {
        flushText();
        actions.push({
          type: "delay",
          ms: ((bytes[i + 2] ?? 1) - 1) + ((bytes[i + 3] ?? 1) - 1) * 255,
        });
        i += 4;
      } else {
        i += 2;
      }
      continue;
    }
    if (!advanced && bytes[i] >= 1 && bytes[i] <= 3 && i + 1 < bytes.length) {
      pushKey(["tap", "down", "up"][bytes[i] - 1] as "tap", bytes[i + 1]);
      i += 2;
      continue;
    }
    const ch = bytes[i];
    text += ch >= 32 && ch < 127 ? String.fromCharCode(ch) : "·";
    i++;
  }
  flushText();
  return actions;
};

export const formatMacroActions = (actions: readonly MacroAction[]): string =>
  actions
    .map((action) => {
      if (action.type === "text") return `"${action.text}"`;
      if (action.type === "delay") return `Delay(${action.ms}ms)`;
      const kind =
        action.type[0].toUpperCase() + action.type.slice(1);
      return `${kind}(${basicKeycodeLabel(action.keycode)})`;
    })
    .join(" ");

const resolveKeyToken = (token: string): number | undefined => {
  const direct = parseKeycodeInput(token);
  if (direct !== undefined) return direct;
  const needle = token.trim().toLowerCase();
  const found = BASIC_KEYCODES.find((k) => {
    const stripped = k.name.replace(/^keyboard\s+/i, "").toLowerCase();
    return (
      k.label.toLowerCase() === needle ||
      k.name.toLowerCase() === needle ||
      stripped === needle ||
      stripped.split(/[^a-z0-9]+/).includes(needle)
    );
  });
  return found?.code;
};

/**
 * Parses the macro editor text syntax:
 * plain text, plus {TAP:key} {DOWN:key} {UP:key} {DELAY:ms} tokens.
 * Keys accept hex (0x04), decimal, or a basic-key label/name (A, Enter).
 */
export const parseMacroText = (input: string): MacroAction[] => {
  const actions: MacroAction[] = [];
  let text = "";
  const flushText = () => {
    if (text) {
      actions.push({ type: "text", text });
      text = "";
    }
  };
  const tokenPattern = /\{(TAP|DOWN|UP|DELAY):([^}]+)\}/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(input)) !== null) {
    text += input.slice(lastIndex, match.index);
    flushText();
    const kind = match[1].toUpperCase();
    const arg = match[2].trim();
    if (kind === "DELAY") {
      const ms = Number(arg);
      if (!Number.isFinite(ms) || ms < 0) {
        throw new Error(`Invalid delay "${arg}".`);
      }
      actions.push({ type: "delay", ms });
    } else {
      const keycode = resolveKeyToken(arg);
      if (keycode === undefined) {
        throw new Error(`Unknown macro key "${arg}".`);
      }
      actions.push({
        type: kind.toLowerCase() as "tap" | "down" | "up",
        keycode,
      });
    }
    lastIndex = match.index + match[0].length;
  }
  text += input.slice(lastIndex);
  flushText();
  return actions;
};

export const macroActionsToText = (actions: readonly MacroAction[]): string =>
  actions
    .map((action) => {
      if (action.type === "text") return action.text;
      if (action.type === "delay") return `{DELAY:${action.ms}}`;
      return `{${action.type.toUpperCase()}:0x${action.keycode
        .toString(16)
        .padStart(2, "0")}}`;
    })
    .join("");
