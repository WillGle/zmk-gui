// Parser for Vial/VIA keyboard layout definitions (the `layouts.keymap`
// KLE-style arrays shipped in vial.json / VIA definition JSON).
//
// Vial definitions tag each key by encoding "row,col" in the first legend
// line (and "index,direction" plus a solo "e" legend for encoders), with
// KLE x/y offsets describing geometry. VIA definitions may omit the
// row,col tag; those keys fall back to sequential row/col assignment.

export interface DefinitionKey {
  row: number;
  col: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface DefinitionEncoder {
  index: number;
  direction: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ParsedDefinition {
  name?: string;
  rows: number;
  cols: number;
  keys: DefinitionKey[];
  encoders: DefinitionEncoder[];
}

interface RawKeyObject {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  label?: string;
  name?: string;
}

const ROWCOL_PATTERN = /^\d+,\d+$/;

export const parseLayoutDefinition = (json: unknown): ParsedDefinition | null => {
  if (typeof json !== "object" || json === null) return null;
  const def = json as {
    name?: string;
    matrix?: { rows?: number; cols?: number };
    layouts?: { keymap?: unknown };
  };
  const keymap = def.layouts?.keymap;
  if (!Array.isArray(keymap)) return null;

  const keys: DefinitionKey[] = [];
  const encoders: DefinitionEncoder[] = [];

  keymap.forEach((rowItems, rowIndex) => {
    if (!Array.isArray(rowItems)) return;
    let cursorX = 0;
    let sequentialCol = 0;
    for (const item of rowItems) {
      let labelText = "";
      let xOffset = 0;
      let yOffset = 0;
      let w = 1;
      let h = 1;
      if (typeof item === "string") {
        labelText = item;
      } else if (typeof item === "object" && item !== null) {
        const obj = item as RawKeyObject;
        xOffset = obj.x ?? 0;
        yOffset = obj.y ?? 0;
        w = obj.w ?? 1;
        h = obj.h ?? 1;
        labelText = obj.label ?? obj.name ?? "";
      } else {
        continue;
      }

      const x = cursorX + xOffset;
      const y = rowIndex + yOffset;
      cursorX = x + w;

      const lines = labelText.replace(/\\n/g, "\n").split("\n").map((s) => s.trim());
      const rowColLine = lines.find((line) => ROWCOL_PATTERN.test(line));
      const displayLine =
        [...lines]
          .reverse()
          .find((line) => line && line !== "e" && !ROWCOL_PATTERN.test(line)) ??
        "";

      if (lines.includes("e") && rowColLine) {
        const [indexRaw, directionRaw] = rowColLine.split(",");
        encoders.push({
          index: Number(indexRaw),
          direction: Number(directionRaw),
          x,
          y,
          w,
          h,
        });
        continue;
      }

      if (rowColLine) {
        const [rowRaw, colRaw] = rowColLine.split(",");
        keys.push({
          row: Number(rowRaw),
          col: Number(colRaw),
          x,
          y,
          w,
          h,
          label: displayLine,
        });
        sequentialCol = Math.max(sequentialCol, Number(colRaw) + 1);
        continue;
      }

      keys.push({
        row: rowIndex,
        col: sequentialCol,
        x,
        y,
        w,
        h,
        label: displayLine || labelText.split("\n")[0]?.trim() || "",
      });
      sequentialCol++;
    }
  });

  if (keys.length === 0) return null;

  return {
    name: def.name,
    rows: def.matrix?.rows ?? 0,
    cols: def.matrix?.cols ?? 0,
    keys,
    encoders,
  };
};
