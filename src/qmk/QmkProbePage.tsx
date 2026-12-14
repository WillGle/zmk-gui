import { useRef, useState } from "react";
import { ArrowLeft, Cable, Unplug } from "lucide-react";

import { ThemePicker } from "../theme/ThemePicker";
import {
  BASIC_KEYCODES,
  basicKeycodeLabel,
  decodeKeycode,
  encodeLayerKey,
  encodeLayerTap,
  encodeModded,
  encodeModTap,
  parseKeycodeInput,
  type LayerKeyKind,
} from "./keycodes";
import {
  buildGetKeyboardValue,
  buildGetKeycode,
  buildGetLayerCount,
  buildGetProtocolVersion,
  buildMacroGetBufferSize,
  buildMacroGetCount,
  buildSetKeycode,
  DYNAMIC_OP,
  getWebHid,
  packAltRepeatEntry,
  packFiveU16Entry,
  packKeyOverrideEntry,
  parseAltRepeatEntry,
  parseFiveU16Entry,
  parseKeyOverrideEntry,
  parseKeycode,
  parseLayerCount,
  parseMacroBufferSize,
  parseMacroCount,
  parseProtocolVersion,
  toHex,
  ViaClient,
  VIA_USAGE_PAGE,
  type DynamicCounts,
  type HidDeviceLike,
  type VialKeyboardId,
} from "./viaClient";

// Unified VIA/Vial editor page: one WebHID transport, VIA basics for any
// VIA-compatible board, Vial dynamic entries (tap dance, combos, key
// overrides, alt-repeat) unlocked when the firmware reports Vial support.

type TabId = "info" | "keymap" | "vial";

interface DeviceInfo {
  viaProtocol: number;
  vial: VialKeyboardId | null;
  layerCount: number | null;
}

interface ProbeEntry {
  label: string;
  requestHex: string;
  responseHex: string;
  decoded: string;
}

const KEYBOARD_VALUE_IDS: ReadonlyArray<{ id: number; label: string }> = [
  { id: 1, label: "Uptime" },
  { id: 2, label: "Layout options" },
  { id: 3, label: "Switch matrix state" },
  { id: 4, label: "Firmware version" },
];

const MOD_BITS = [
  { bit: 0x01, name: "Ctrl" },
  { bit: 0x02, name: "Shift" },
  { bit: 0x04, name: "Alt" },
  { bit: 0x08, name: "Gui" },
] as const;

const decodeMacro = (bytes: Uint8Array, advanced: boolean): string => {
  const parts: string[] = [];
  let text = "";
  const flushText = () => {
    if (text) {
      parts.push(`"${text}"`);
      text = "";
    }
  };
  const pushAction = (kind: string, codes: number[]) => {
    flushText();
    parts.push(
      `${kind}(${codes.map((c) => basicKeycodeLabel(c)).join("+")})`
    );
  };

  let i = 0;
  while (i < bytes.length) {
    if (advanced && bytes[i] === 0x01) {
      const act = bytes[i + 1] ?? 0;
      if (act >= 1 && act <= 3 && i + 2 < bytes.length) {
        pushAction(["Tap", "Down", "Up"][act - 1], [bytes[i + 2]]);
        i += 3;
        continue;
      }
      if (act >= 5 && act <= 7 && i + 3 < bytes.length) {
        let kc = (bytes[i + 2] ?? 0) | ((bytes[i + 3] ?? 0) << 8);
        if (kc > 0xff00) kc = (kc & 0xff) << 8;
        pushAction(
          ["Tap", "Down", "Up"][act - 5],
          [kc <= 0xff ? kc : kc]
        );
        i += 4;
        continue;
      }
      if (act === 4 && i + 3 < bytes.length) {
        const delay =
          ((bytes[i + 2] ?? 1) - 1) + ((bytes[i + 3] ?? 1) - 1) * 255;
        flushText();
        parts.push(`Delay(${delay}ms)`);
        i += 4;
        continue;
      }
      i += 2;
      continue;
    }
    if (!advanced && bytes[i] >= 1 && bytes[i] <= 3 && i + 1 < bytes.length) {
      pushAction(["Tap", "Down", "Up"][bytes[i] - 1], [bytes[i + 1]]);
      i += 2;
      continue;
    }
    const ch = bytes[i];
    text += ch >= 32 && ch < 127 ? String.fromCharCode(ch) : "·";
    i++;
  }
  flushText();
  return parts.join(" ");
};

interface DynamicEntryListProps {
  title: string;
  fieldLabels: string[];
  keycodeFields: ReadonlySet<number>;
  entries: number[][];
  onFieldChange: (entryIndex: number, fieldIndex: number, value: number) => void;
  onSave: (entryIndex: number) => void;
  busy: boolean;
}

const DynamicEntryList = ({
  title,
  fieldLabels,
  keycodeFields,
  entries,
  onFieldChange,
  onSave,
  busy,
}: DynamicEntryListProps) => (
  <section className="rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-sm">
    <h3 className="mb-1 text-sm font-semibold">
      {title}{" "}
      <span className="font-normal text-base-content/50">
        ({entries.length} entries)
      </span>
    </h3>
    {entries.length === 0 ? (
      <p className="py-3 text-sm italic text-base-content/50">
        No entries reported by the firmware.
      </p>
    ) : (
      <div className="flex flex-col gap-2">
        {entries.map((entry, entryIndex) => (
          <div
            key={entryIndex}
            className="flex flex-wrap items-end gap-2 rounded-xl border border-base-content/10 bg-base-100 px-3 py-2"
          >
            <span className="w-8 pb-2 text-xs font-semibold text-base-content/50">
              #{entryIndex}
            </span>
            {fieldLabels.map((fieldLabel, fieldIndex) => {
              const value = entry[fieldIndex] ?? 0;
              const isKeycode = keycodeFields.has(fieldIndex);
              return (
                <label
                  key={fieldLabel}
                  className="flex flex-col gap-1 text-[11px] font-medium text-base-content/60"
                >
                  {fieldLabel}
                  <input
                    key={`${entryIndex}-${fieldIndex}-${value}`}
                    defaultValue={
                      isKeycode ? `0x${value.toString(16)}` : String(value)
                    }
                    onBlur={(event) => {
                      const parsed = parseKeycodeInput(event.target.value);
                      if (parsed !== undefined && parsed !== value) {
                        onFieldChange(entryIndex, fieldIndex, parsed);
                      }
                    }}
                    className="h-9 w-24 rounded-lg border border-base-content/15 bg-base-200 px-2 font-mono text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    title={
                      isKeycode
                        ? `${decodeKeycode(value)} (0x${value
                            .toString(16)
                            .padStart(4, "0")})`
                        : undefined
                    }
                  />
                  {isKeycode && (
                    <span className="max-w-24 truncate font-normal text-base-content/50">
                      {decodeKeycode(value)}
                    </span>
                  )}
                </label>
              );
            })}
            <button
              type="button"
              disabled={busy}
              onClick={() => onSave(entryIndex)}
              className="mb-4 inline-flex h-9 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-content transition hover:opacity-90 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              Save
            </button>
          </div>
        ))}
      </div>
    )}
  </section>
);

export const QmkProbePage = () => {
  const supported = getWebHid() !== undefined;
  const clientRef = useRef<ViaClient | null>(null);

  const [device, setDevice] = useState<HidDeviceLike | null>(null);
  const [info, setInfo] = useState<DeviceInfo | null>(null);
  const [tab, setTab] = useState<TabId>("info");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [entries, setEntries] = useState<ProbeEntry[]>([]);

  // Keymap tab state
  const [rowsInput, setRowsInput] = useState(5);
  const [colsInput, setColsInput] = useState(14);
  const [keymapLayerCount, setKeymapLayerCount] = useState(4);
  const [keymapData, setKeymapData] = useState<number[][][] | null>(null);
  const [selectedLayer, setSelectedLayer] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [keySearch, setKeySearch] = useState("");
  const [modSide, setModSide] = useState<"L" | "R">("L");
  const [modBits, setModBits] = useState<ReadonlySet<number>>(new Set());
  const [tapKeycode, setTapKeycode] = useState<number | undefined>(undefined);
  const [ltLayer, setLtLayer] = useState(1);

  // Vial tab state
  const [counts, setCounts] = useState<DynamicCounts | null>(null);
  const [tapDanceEntries, setTapDanceEntries] = useState<number[][]>([]);
  const [comboEntries, setComboEntries] = useState<number[][]>([]);
  const [keyOverrideEntries, setKeyOverrideEntries] = useState<number[][]>([]);
  const [altRepeatEntries, setAltRepeatEntries] = useState<number[][]>([]);
  const [macroCount, setMacroCount] = useState<number | null>(null);
  const [macroBufferSize, setMacroBufferSize] = useState<number | null>(null);
  const [macroTexts, setMacroTexts] = useState<string[]>([]);

  // Macro single-read state (Info tab)
  const [layer, setLayer] = useState(0);
  const [row, setRow] = useState(0);
  const [col, setCol] = useState(0);

  const run = async (
    label: string,
    build: () => Uint8Array,
    decode: (data: Uint8Array) => string
  ) => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    const request = build();
    try {
      const response = await client.request(request);
      setEntries((prev) =>
        [
          {
            label,
            requestHex: toHex(request),
            responseHex: toHex(response),
            decoded: decode(response),
          },
          ...prev,
        ].slice(0, 50)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  };

  const connect = async () => {
    setError(undefined);
    const hid = getWebHid();
    if (!hid) return;
    try {
      const [selected] = await hid.requestDevice({
        filters: [{ usagePage: VIA_USAGE_PAGE }],
      });
      if (!selected) throw new Error("No device selected.");
      const client = new ViaClient(selected);
      await client.connect();
      clientRef.current = client;
      setDevice(selected);

      // Detection: VIA protocol version, then optional Vial identity.
      let viaProtocol = 0;
      let vial: VialKeyboardId | null = null;
      let detectedLayerCount: number | null = null;
      try {
        const data = await client.request(buildGetProtocolVersion());
        const v = parseProtocolVersion(data);
        viaProtocol = (v.major << 8) | v.minor;
      } catch {
        // Keep connecting; individual reads will surface errors.
      }
      vial = await client.getVialInfo();
      try {
        const data = await client.request(buildGetLayerCount());
        detectedLayerCount = parseLayerCount(data);
        if (detectedLayerCount > 0) setKeymapLayerCount(detectedLayerCount);
      } catch {
        // Layer count is advisory for the keymap tab.
      }
      setInfo({ viaProtocol, vial, layerCount: detectedLayerCount });

      if (vial && vial.vialProtocol >= 4) {
        try {
          const dynamicCounts = await client.getDynamicCounts();
          setCounts(dynamicCounts);
          const [tapDance, combos, overrides, altRepeats] = await Promise.all([
            Promise.all(
              Array.from({ length: dynamicCounts.tapDance }, (_, i) =>
                client
                  .getDynamicEntry(DYNAMIC_OP.tapDanceGet, i)
                  .then(parseFiveU16Entry)
                  .catch(() => [0, 0, 0, 0, 0])
              )
            ),
            Promise.all(
              Array.from({ length: dynamicCounts.combo }, (_, i) =>
                client
                  .getDynamicEntry(DYNAMIC_OP.comboGet, i)
                  .then(parseFiveU16Entry)
                  .catch(() => [0, 0, 0, 0, 0])
              )
            ),
            Promise.all(
              Array.from({ length: dynamicCounts.keyOverride }, (_, i) =>
                client
                  .getDynamicEntry(DYNAMIC_OP.keyOverrideGet, i)
                  .then(parseKeyOverrideEntry)
                  .catch(() => [0, 0, 0, 0, 0, 0, 0])
              )
            ),
            Promise.all(
              Array.from({ length: dynamicCounts.altRepeat }, (_, i) =>
                client
                  .getDynamicEntry(DYNAMIC_OP.altRepeatGet, i)
                  .then(parseAltRepeatEntry)
                  .catch(() => [0, 0, 0, 0])
              )
            ),
          ]);
          setTapDanceEntries(tapDance);
          setComboEntries(combos);
          setKeyOverrideEntries(overrides);
          setAltRepeatEntries(altRepeats);
        } catch {
          // Dynamic entries are optional; the VIA basics still work.
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the device. On Linux, make sure the raw HID interface is accessible (udev rules for QMK devices)."
      );
    }
  };

  const disconnect = async () => {
    await clientRef.current?.disconnect();
    clientRef.current = null;
    setDevice(null);
    setInfo(null);
    setCounts(null);
    setKeymapData(null);
    setSelectedCell(null);
    setError(undefined);
  };

  const loadMacros = async () => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const count = parseMacroCount(await client.request(buildMacroGetCount()));
      const size = parseMacroBufferSize(
        await client.request(buildMacroGetBufferSize())
      );
      setMacroCount(count);
      setMacroBufferSize(size);
      if (size > 0 && count > 0) {
        const buffer = await client.getMacroBuffer(size);
        const segments: Uint8Array[] = [];
        let start = 0;
        for (let i = 0; i < buffer.length && segments.length < count; i++) {
          if (buffer[i] === 0) {
            segments.push(buffer.slice(start, i));
            start = i + 1;
          }
        }
        while (segments.length < count) segments.push(new Uint8Array(0));
        const advanced = (info?.vial?.vialProtocol ?? 0) >= 2;
        setMacroTexts(segments.map((s) => decodeMacro(s, advanced)));
      } else {
        setMacroTexts([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load macros.");
    } finally {
      setBusy(false);
    }
  };

  const readKeymap = async () => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const buffer = await client.getKeymapBuffer(
        keymapLayerCount,
        rowsInput,
        colsInput
      );
      const layers: number[][][] = [];
      for (let l = 0; l < keymapLayerCount; l++) {
        layers.push(
          Array.from({ length: rowsInput }, (_, r) =>
            Array.from({ length: colsInput }, (_, c) => {
              const offset = (l * rowsInput * colsInput + r * colsInput + c) * 2;
              return ((buffer[offset] ?? 0) << 8) | (buffer[offset + 1] ?? 0);
            })
          )
        );
      }
      setKeymapData(layers);
      if (selectedLayer >= layers.length) setSelectedLayer(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read keymap.");
    } finally {
      setBusy(false);
    }
  };

  const writeSelectedCell = async (keycode: number) => {
    const client = clientRef.current;
    if (!client || !selectedCell || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await client.request(
        buildSetKeycode(selectedLayer, selectedCell.row, selectedCell.col, keycode)
      );
      setKeymapData((prev) => {
        if (!prev) return prev;
        const next = prev.map((layerData) => layerData.map((rowData) => [...rowData]));
        next[selectedLayer][selectedCell.row][selectedCell.col] = keycode;
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to write keycode.");
    } finally {
      setBusy(false);
    }
  };

  const currentMod5 = () => {
    let mod5 = modSide === "R" ? 0x10 : 0;
    for (const bit of modBits) mod5 |= bit;
    return mod5;
  };

  const saveDynamicEntry = async (
    op: number,
    index: number,
    pack: (values: number[]) => number[]
  ) => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const source =
        op === DYNAMIC_OP.tapDanceSet
          ? tapDanceEntries
          : op === DYNAMIC_OP.comboSet
            ? comboEntries
            : op === DYNAMIC_OP.keyOverrideSet
              ? keyOverrideEntries
              : altRepeatEntries;
      await client.setDynamicEntry(op, index, pack(source[index] ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save entry.");
    } finally {
      setBusy(false);
    }
  };

  const updateEntryField = (
    setter: React.Dispatch<React.SetStateAction<number[][]>>,
    entryIndex: number,
    fieldIndex: number,
    value: number
  ) =>
    setter((prev) =>
      prev.map((entry, i) =>
        i === entryIndex
          ? entry.map((field, j) => (j === fieldIndex ? value : field))
          : entry
      )
    );

  const actionButtonStyles =
    "inline-flex h-9 items-center gap-1.5 rounded-lg border border-base-content/15 bg-base-100 px-3 text-sm font-medium transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";
  const numberInputStyles =
    "h-9 w-16 rounded-lg border border-base-content/15 bg-base-100 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";
  const tabButtonStyles = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
      active
        ? "bg-primary text-primary-content"
        : "bg-base-content/10 text-base-content/65 hover:text-base-content"
    }`;

  const filteredBasicKeys = BASIC_KEYCODES.filter((k) => {
    const q = keySearch.trim().toLowerCase();
    return (
      !q ||
      k.label.toLowerCase().includes(q) ||
      k.name.toLowerCase().includes(q) ||
      k.code.toString() === q
    );
  });

  return (
    <div className="h-full overflow-y-auto bg-base-300 text-base-content">
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <a
            href="#/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-base-content/65 transition hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to editor
          </a>
          <ThemePicker />
        </div>

        <div>
          <h1 className="text-xl font-semibold">QMK / VIA / Vial editor</h1>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-base-content/65">
            One web app over WebHID: VIA basics (keycodes and layers) for any
            VIA-compatible board, plus Vial dynamic entries (tap dance,
            combos, key overrides, alt-repeat) and macros when the firmware
            reports Vial support. Writes apply to the device immediately.
            Requires Chrome or Edge; on Linux the raw HID interface must be
            accessible (QMK udev rules).
          </p>
        </div>

        {!supported ? (
          <div
            role="alert"
            className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm leading-6"
          >
            This browser does not expose WebHID (`navigator.hid`), so VIA
            devices cannot be reached. Please open this page in Chrome or
            Edge on desktop.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {!device ? (
                <button
                  type="button"
                  onClick={() => void connect()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-content transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Cable className="size-4" aria-hidden="true" />
                  Connect VIA device
                </button>
              ) : (
                <>
                  <span className="text-sm text-base-content/75">
                    {device.productName ?? "VIA device"}
                    {device.vendorId !== undefined &&
                      device.productId !== undefined &&
                      ` — VID ${device.vendorId.toString(16).padStart(4, "0")} / PID ${device.productId.toString(16).padStart(4, "0")}`}
                    {info &&
                      ` · VIA 0x${info.viaProtocol.toString(16).padStart(4, "0")}`}
                    {info?.vial &&
                      ` · Vial protocol ${info.vial.vialProtocol} (${info.vial.keyboardIdHex})`}
                    {!info?.vial && info && " · VIA-only board"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void disconnect()}
                    className={actionButtonStyles}
                  >
                    <Unplug className="size-4" aria-hidden="true" />
                    Disconnect
                  </button>
                </>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm leading-6 [overflow-wrap:anywhere]"
              >
                {error}
              </div>
            )}

            <div className="flex gap-1" role="tablist" aria-label="Editor sections">
              <button type="button" role="tab" aria-selected={tab === "info"} onClick={() => setTab("info")} className={tabButtonStyles(tab === "info")}>
                Info
              </button>
              <button type="button" role="tab" aria-selected={tab === "keymap"} onClick={() => setTab("keymap")} className={tabButtonStyles(tab === "keymap")}>
                Keymap
              </button>
              <button type="button" role="tab" aria-selected={tab === "vial"} onClick={() => setTab("vial")} className={tabButtonStyles(tab === "vial")}>
                Vial / Macros
              </button>
            </div>

            {tab === "info" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end gap-2">
                  <button
                    type="button"
                    disabled={!device || busy}
                    onClick={() =>
                      void run("Protocol version", buildGetProtocolVersion, (d) => {
                        const v = parseProtocolVersion(d);
                        const value = (v.major << 8) | v.minor;
                        return `VIA protocol 0x${value.toString(16).padStart(4, "0")} (${value})`;
                      })
                    }
                    className={actionButtonStyles}
                  >
                    Read protocol version
                  </button>
                  {KEYBOARD_VALUE_IDS.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      disabled={!device || busy}
                      onClick={() =>
                        void run(label, () => buildGetKeyboardValue(id), (d) =>
                          id === 3
                            ? toHex(d.slice(2))
                            : `0x${((((d[2] ?? 0) << 24) | ((d[3] ?? 0) << 16) | ((d[4] ?? 0) << 8) | (d[5] ?? 0)) >>> 0).toString(16).padStart(8, "0")}`
                        )
                      }
                      className={actionButtonStyles}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={!device || busy}
                    onClick={() =>
                      void run("Layer count", buildGetLayerCount, (d) => `${parseLayerCount(d)} layers`)
                    }
                    className={actionButtonStyles}
                  >
                    Read layer count
                  </button>
                </div>

                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Layer
                    <input type="number" min={0} value={layer} onChange={(e) => setLayer(Number(e.target.value))} className={numberInputStyles} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Row
                    <input type="number" min={0} value={row} onChange={(e) => setRow(Number(e.target.value))} className={numberInputStyles} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Col
                    <input type="number" min={0} value={col} onChange={(e) => setCol(Number(e.target.value))} className={numberInputStyles} />
                  </label>
                  <button
                    type="button"
                    disabled={!device || busy}
                    onClick={() =>
                      void run(`Keycode L${layer} R${row} C${col}`, () => buildGetKeycode(layer, row, col), (d) => `0x${parseKeycode(d).toString(16).padStart(4, "0")} ${decodeKeycode(parseKeycode(d))}`)
                    }
                    className={actionButtonStyles}
                  >
                    Read keycode
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {entries.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-base-content/20 px-4 py-6 text-center text-sm italic text-base-content/50">
                      No responses yet. Connect a device and run a read.
                    </p>
                  ) : (
                    entries.map((entry, index) => (
                      <div key={`${index}-${entry.label}`} className="rounded-xl border border-base-content/10 bg-base-200 px-4 py-3 shadow-sm">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h2 className="text-sm font-semibold">{entry.label}</h2>
                          <span className="font-mono text-sm font-bold text-primary">{entry.decoded}</span>
                        </div>
                        <p className="mt-1 break-all font-mono text-xs leading-5 text-base-content/60">→ {entry.requestHex}</p>
                        <p className="break-all font-mono text-xs leading-5 text-base-content/60">← {entry.responseHex}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === "keymap" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Rows
                    <input type="number" min={1} max={32} value={rowsInput} onChange={(e) => setRowsInput(Math.max(1, Number(e.target.value) || 1))} className={numberInputStyles} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Cols
                    <input type="number" min={1} max={32} value={colsInput} onChange={(e) => setColsInput(Math.max(1, Number(e.target.value) || 1))} className={numberInputStyles} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Layers
                    <input type="number" min={1} max={32} value={keymapLayerCount} onChange={(e) => setKeymapLayerCount(Math.max(1, Number(e.target.value) || 1))} className={numberInputStyles} />
                  </label>
                  <button type="button" disabled={!device || busy} onClick={() => void readKeymap()} className={actionButtonStyles}>
                    Read full keymap
                  </button>
                  <p className="max-w-md text-xs leading-5 text-base-content/55">
                    VIA does not report matrix size. Enter your board&apos;s
                    rows/cols (e.g. 5×14 for a 65% board), then read.
                  </p>
                </div>

                {keymapData && (
                  <>
                    <div className="flex flex-wrap gap-1" role="tablist" aria-label="Layers">
                      {keymapData.map((_, layerIndex) => (
                        <button
                          key={layerIndex}
                          type="button"
                          role="tab"
                          aria-selected={selectedLayer === layerIndex}
                          onClick={() => {
                            setSelectedLayer(layerIndex);
                            setSelectedCell(null);
                          }}
                          className={tabButtonStyles(selectedLayer === layerIndex)}
                        >
                          Layer {layerIndex}
                        </button>
                      ))}
                    </div>

                    <div
                      className="grid gap-1 overflow-x-auto pb-1"
                      style={{ gridTemplateColumns: `repeat(${colsInput}, minmax(3.5rem, 1fr))` }}
                    >
                      {keymapData[selectedLayer]?.flatMap((rowData, r) =>
                        rowData.map((keycode, c) => {
                          const selected =
                            selectedCell?.row === r && selectedCell?.col === c;
                          return (
                            <button
                              key={`${r}-${c}`}
                              type="button"
                              aria-pressed={selected}
                              title={`Layer ${selectedLayer} row ${r} col ${c}: 0x${keycode.toString(16).padStart(4, "0")}`}
                              onClick={() => setSelectedCell({ row: r, col: c })}
                              className={`flex h-11 min-w-0 items-center justify-center rounded-lg border px-1 text-center text-[11px] font-medium leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                                selected
                                  ? "border-primary bg-primary text-primary-content"
                                  : "border-base-content/10 bg-base-100 text-base-content/75 hover:border-primary hover:text-primary"
                              }`}
                            >
                              <span className="min-w-0 break-words">{decodeKeycode(keycode)}</span>
                            </button>
                          );
                        })
                      )}
                    </div>

                    <div className="rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-sm">
                      <h3 className="text-sm font-semibold">
                        {selectedCell
                          ? `Assign to layer ${selectedLayer}, row ${selectedCell.row}, col ${selectedCell.col}`
                          : "Select a cell first, then tap a keycode to write it"}
                      </h3>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium text-base-content/60">Mods:</span>
                        {(["L", "R"] as const).map((side) => (
                          <button
                            key={side}
                            type="button"
                            aria-pressed={modSide === side}
                            onClick={() => setModSide(side)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                              modSide === side
                                ? "border-primary bg-primary text-primary-content"
                                : "border-base-content/15 bg-base-100 hover:border-primary"
                            }`}
                          >
                            {side === "L" ? "Left" : "Right"}
                          </button>
                        ))}
                        {MOD_BITS.map(({ bit, name }) => {
                          const active = modBits.has(bit);
                          return (
                            <button
                              key={name}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                setModBits((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(bit)) next.delete(bit);
                                  else next.add(bit);
                                  return next;
                                })
                              }
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                                active
                                  ? "border-primary bg-primary text-primary-content"
                                  : "border-base-content/15 bg-base-100 hover:border-primary"
                              }`}
                            >
                              {active ? "✓ " : "+ "}
                              {modSide}
                              {name}
                            </button>
                          );
                        })}
                        <span className="text-xs text-base-content/50">
                          (applies to the next tapped basic key)
                        </span>
                      </div>

                      <input
                        value={keySearch}
                        onChange={(e) => setKeySearch(e.target.value)}
                        placeholder="Search keycodes…"
                        aria-label="Search keycodes"
                        className="mt-3 h-10 w-full max-w-sm rounded-lg border border-base-content/15 bg-base-100 px-3 text-sm placeholder:text-base-content/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <div className="mt-2 grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto rounded-xl border border-base-content/10 bg-base-100/60 p-2 sm:grid-cols-6 lg:grid-cols-8">
                        {filteredBasicKeys.map((k) => (
                          <button
                            key={k.code}
                            type="button"
                            disabled={!selectedCell || busy}
                            title={`${k.name} (0x${k.code.toString(16)})`}
                            onClick={() => {
                              setTapKeycode(k.code);
                              const mod5 = currentMod5();
                              void writeSelectedCell(
                                mod5 ? encodeModded(mod5, k.code) : k.code
                              );
                            }}
                            className="flex min-h-10 min-w-0 items-center justify-center rounded-lg border border-base-content/10 bg-base-100 px-1 py-1 text-center text-[11px] font-medium leading-tight text-base-content/75 transition hover:border-primary hover:text-primary disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            <span className="min-w-0 break-words">{k.label}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={!selectedCell || busy}
                          title="KC_NO (0x0000)"
                          onClick={() => void writeSelectedCell(0)}
                          className="flex min-h-10 items-center justify-center rounded-lg border border-base-content/10 bg-base-100 px-1 text-[11px] font-medium text-base-content/75 transition hover:border-primary hover:text-primary disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          —
                        </button>
                        <button
                          type="button"
                          disabled={!selectedCell || busy}
                          title="KC_TRNS (0x0001)"
                          onClick={() => void writeSelectedCell(1)}
                          className="flex min-h-10 items-center justify-center rounded-lg border border-base-content/10 bg-base-100 px-1 text-[11px] font-medium text-base-content/75 transition hover:border-primary hover:text-primary disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          Transp
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium text-base-content/60">Layer keys:</span>
                        {(["MO", "TG", "TO", "DF", "OSL", "TT"] as LayerKeyKind[]).map((kind) =>
                          Array.from({ length: keymapLayerCount }, (_, l) => (
                            <button
                              key={`${kind}-${l}`}
                              type="button"
                              disabled={!selectedCell || busy}
                              onClick={() =>
                                void writeSelectedCell(encodeLayerKey(kind, l))
                              }
                              className="rounded-lg border border-base-content/15 bg-base-100 px-2.5 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                            >
                              {kind}({l})
                            </button>
                          ))
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                          Tap layer
                          <input type="number" min={0} value={ltLayer} onChange={(e) => setLtLayer(Number(e.target.value) || 0)} className={numberInputStyles} />
                        </label>
                        <span className="pb-2 text-xs text-base-content/60">
                          Tap key:{" "}
                          <span className="font-mono font-semibold text-base-content">
                            {tapKeycode !== undefined
                              ? `${basicKeycodeLabel(tapKeycode)} (0x${tapKeycode.toString(16)})`
                              : "tap a basic key first"}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={!selectedCell || busy || tapKeycode === undefined}
                          onClick={() =>
                            tapKeycode !== undefined &&
                            void writeSelectedCell(encodeLayerTap(ltLayer, tapKeycode))
                          }
                          className={actionButtonStyles}
                        >
                          Write LT
                        </button>
                        <button
                          type="button"
                          disabled={!selectedCell || busy || tapKeycode === undefined}
                          onClick={() =>
                            tapKeycode !== undefined &&
                            void writeSelectedCell(encodeModTap(currentMod5(), tapKeycode))
                          }
                          className={actionButtonStyles}
                        >
                          Write MT (current mods)
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === "vial" && (
              <div className="flex flex-col gap-4">
                {!device ? (
                  <p className="rounded-xl border border-dashed border-base-content/20 px-4 py-6 text-center text-sm italic text-base-content/50">
                    Connect a device first.
                  </p>
                ) : !info?.vial ? (
                  <p className="rounded-xl border border-base-content/10 bg-base-200 px-4 py-4 text-sm leading-6 text-base-content/70">
                    This board speaks plain VIA. Tap dance, combos, key
                    overrides and alt-repeat require Vial firmware
                    (vial-qmk) — they unlock automatically here when you
                    connect a Vial board. Macros below are part of VIA
                    itself and work on either.
                  </p>
                ) : info.vial.vialProtocol < 4 ? (
                  <p className="rounded-xl border border-base-content/10 bg-base-200 px-4 py-4 text-sm leading-6 text-base-content/70">
                    Connected to Vial protocol {info.vial.vialProtocol}.
                    Dynamic entries (tap dance, combos, key overrides)
                    need protocol 4 or newer. Macros below still work.
                  </p>
                ) : (
                  <>
                    {counts && (
                      <p className="text-xs leading-5 text-base-content/55">
                        Firmware reports {counts.tapDance} tap dance,{" "}
                        {counts.combo} combo, {counts.keyOverride} key
                        override, and {counts.altRepeat} alt-repeat entries.
                      </p>
                    )}
                    <DynamicEntryList
                      title="Tap dance"
                      fieldLabels={["On tap", "On hold", "On double tap", "On double hold", "On tap+hold"]}
                      keycodeFields={new Set([0, 1, 2, 3, 4])}
                      entries={tapDanceEntries}
                      busy={busy}
                      onFieldChange={(ei, fi, v) => updateEntryField(setTapDanceEntries, ei, fi, v)}
                      onSave={(ei) => void saveDynamicEntry(DYNAMIC_OP.tapDanceSet, ei, packFiveU16Entry)}
                    />
                    <DynamicEntryList
                      title="Combos"
                      fieldLabels={["Key 1", "Key 2", "Key 3", "Key 4", "Output"]}
                      keycodeFields={new Set([0, 1, 2, 3, 4])}
                      entries={comboEntries}
                      busy={busy}
                      onFieldChange={(ei, fi, v) => updateEntryField(setComboEntries, ei, fi, v)}
                      onSave={(ei) => void saveDynamicEntry(DYNAMIC_OP.comboSet, ei, packFiveU16Entry)}
                    />
                    <DynamicEntryList
                      title="Key overrides"
                      fieldLabels={["Trigger", "Replacement", "Layers mask", "Trigger mods", "Negative mod mask", "Suppressed mods", "Options"]}
                      keycodeFields={new Set([0, 1])}
                      entries={keyOverrideEntries}
                      busy={busy}
                      onFieldChange={(ei, fi, v) => updateEntryField(setKeyOverrideEntries, ei, fi, v)}
                      onSave={(ei) => void saveDynamicEntry(DYNAMIC_OP.keyOverrideSet, ei, packKeyOverrideEntry)}
                    />
                    <p className="-mt-2 px-1 text-xs leading-5 text-base-content/55">
                      Key override options bits: 1 = trigger on down, 2 =
                      required mod down, 4 = negative mod up, 8 = one mod,
                      16 = no re-register trigger, 32 = no unregister on
                      other key down, 128 = enabled.
                    </p>
                    <DynamicEntryList
                      title="Alt-repeat key"
                      fieldLabels={["Keycode", "Alt keycode", "Allowed mods", "Options"]}
                      keycodeFields={new Set([0, 1])}
                      entries={altRepeatEntries}
                      busy={busy}
                      onFieldChange={(ei, fi, v) => updateEntryField(setAltRepeatEntries, ei, fi, v)}
                      onSave={(ei) => void saveDynamicEntry(DYNAMIC_OP.altRepeatSet, ei, packAltRepeatEntry)}
                    />
                  </>
                )}

                <section className="rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">
                      Macros{" "}
                      <span className="font-normal text-base-content/50">
                        {macroCount !== null
                          ? `(${macroCount} macros, ${macroBufferSize ?? 0} bytes buffer)`
                          : ""}
                      </span>
                    </h3>
                    <button
                      type="button"
                      disabled={!device || busy}
                      onClick={() => void loadMacros()}
                      className={actionButtonStyles}
                    >
                      Load macros
                    </button>
                  </div>
                  {macroTexts.length === 0 ? (
                    <p className="py-3 text-sm italic text-base-content/50">
                      {macroCount === null
                        ? "Load to decode the device macro buffer (read-only in this phase)."
                        : "No macros stored on this device."}
                    </p>
                  ) : (
                    <ol className="mt-2 flex flex-col gap-1.5">
                      {macroTexts.map((text, i) => (
                        <li
                          key={i}
                          className="rounded-lg border border-base-content/10 bg-base-100 px-3 py-2 font-mono text-xs leading-5 [overflow-wrap:anywhere]"
                        >
                          <span className="font-semibold text-primary">M{i}</span>{" "}
                          {text || <span className="text-base-content/40">(empty)</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
