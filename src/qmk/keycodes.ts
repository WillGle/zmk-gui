import {
  hid_usage_get_binding_labels,
  hid_usage_page_get_ids,
} from "../hid-usages";

// QMK keycode model (subset needed by the editor):
// - Basic keycodes equal HID keyboard-page usage ids (KC_A = 4, ...).
// - QK_MODS      0x0100..0x1FFF: modded key   (mods5 << 8) | kc
// - QK_MOD_TAP   0x2000..0x3FFF: MT(mod, kc)  (mod5 << 8) | kc
// - QK_LAYER_TAP 0x4000..0x4FFF: LT(layer, kc)(layer << 8) | kc
// - Layer keys   0x5200..0x52DF: TO/MO/DF/TG/OSL/OSM/TT + layer-or-mod
// Ranges from QMK quantum/keycodes.h; 5-bit mods from quantum/modifiers.h
// (bits 0-3 = Ctrl/Shift/Alt/Gui, bit 4 = right-hand flag).

export const KC_NO = 0x0000;
export const KC_TRNS = 0x0001;

export interface BasicKeycode {
  code: number;
  label: string;
  name: string;
}

export const BASIC_KEYCODES: BasicKeycode[] = (() => {
  const page = hid_usage_page_get_ids(7);
  if (!page) return [];
  return page.UsageIds.filter((usage) => usage.Id >= 4).map((usage) => ({
    code: usage.Id,
    label:
      hid_usage_get_binding_labels((7 << 16) | usage.Id).short ?? usage.Name,
    name: usage.Name,
  }));
})();

export const basicKeycodeLabel = (code: number): string => {
  if (code === KC_NO) return "—";
  if (code === KC_TRNS) return "Transp";
  const found = BASIC_KEYCODES.find((k) => k.code === code);
  return found ? found.label : `0x${code.toString(16).padStart(2, "0")}`;
};

const MOD_NAMES = ["Ctrl", "Shift", "Alt", "Gui"] as const;

export const mod5Label = (mod5: number): string => {
  const side = mod5 & 0x10 ? "R" : "L";
  const parts = MOD_NAMES.filter((_, i) => mod5 & (1 << i)).map(
    (name) => `${side}${name}`
  );
  return parts.length > 0 ? parts.join("+") : "None";
};

export const encodeModded = (mod5: number, kc: number) =>
  0x0100 | ((mod5 & 0x1f) << 8) | (kc & 0xff);

export const encodeModTap = (mod5: number, kc: number) =>
  0x2000 | ((mod5 & 0x1f) << 8) | (kc & 0xff);

export const encodeLayerTap = (layer: number, kc: number) =>
  0x4000 | ((layer & 0x0f) << 8) | (kc & 0xff);

export type LayerKeyKind = "TO" | "MO" | "DF" | "TG" | "OSL" | "TT";

const LAYER_KEY_BASE: Record<LayerKeyKind, number> = {
  TO: 0x5200,
  MO: 0x5220,
  DF: 0x5240,
  TG: 0x5260,
  OSL: 0x5280,
  TT: 0x52c0,
};

export const encodeLayerKey = (kind: LayerKeyKind, layer: number) =>
  LAYER_KEY_BASE[kind] | (layer & 0x1f);

export const encodeOneShotMod = (mod5: number) => 0x52a0 | (mod5 & 0x1f);

const LAYER_KEY_DECODE: ReadonlyArray<{
  base: number;
  kind: LayerKeyKind | "OSM";
}> = [
  { base: 0x5200, kind: "TO" },
  { base: 0x5220, kind: "MO" },
  { base: 0x5240, kind: "DF" },
  { base: 0x5260, kind: "TG" },
  { base: 0x5280, kind: "OSL" },
  { base: 0x52a0, kind: "OSM" },
  { base: 0x52c0, kind: "TT" },
];

export const decodeKeycode = (code: number): string => {
  if (code === KC_NO) return "—";
  if (code === KC_TRNS) return "Transp";
  if (code >= 0x0100 && code <= 0x1fff) {
    return `${mod5Label((code >> 8) & 0x1f)}+${basicKeycodeLabel(code & 0xff)}`;
  }
  if (code >= 0x2000 && code <= 0x3fff) {
    return `MT(${mod5Label((code >> 8) & 0x1f)},${basicKeycodeLabel(code & 0xff)})`;
  }
  if (code >= 0x4000 && code <= 0x4fff) {
    return `LT(${(code >> 8) & 0x0f},${basicKeycodeLabel(code & 0xff)})`;
  }
  for (const { base, kind } of LAYER_KEY_DECODE) {
    if (code >= base && code < base + 0x20) {
      const value = code & 0x1f;
      return kind === "OSM"
        ? `OSM(${mod5Label(value)})`
        : `${kind}(${value})`;
    }
  }
  if (code <= 0xff) return basicKeycodeLabel(code);
  return `0x${code.toString(16).padStart(4, "0")}`;
};

/** Parse a user-typed keycode: decimal, or hex with a 0x prefix. */
export const parseKeycodeInput = (text: string): number | undefined => {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  const value = /^0x[0-9a-f]+$/i.test(trimmed)
    ? parseInt(trimmed, 16)
    : /^\d+$/.test(trimmed)
      ? parseInt(trimmed, 10)
      : NaN;
  return Number.isInteger(value) && value >= 0 && value <= 0xffff
    ? value
    : undefined;
};
