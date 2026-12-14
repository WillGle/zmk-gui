import { useEffect, useMemo, useRef, useState } from "react";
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
  buildGetEncoder,
  buildGetKeyboardValue,
  buildGetKeycode,
  buildGetLayerCount,
  buildGetProtocolVersion,
  buildLightingGet,
  buildLightingSave,
  buildLightingSet,
  buildMacroGetBufferSize,
  buildMacroGetCount,
  buildSetEncoder,
  buildSetKeycode,
  buildVialGetEncoder,
  buildVialRgbSetMode,
  buildVialRgbSupported,
  buildVialSetEncoder,
  DYNAMIC_OP,
  getWebHid,
  LIGHTING_IDS,
  packAltRepeatEntry,
  packFiveU16Entry,
  packKeyOverrideEntry,
  parseAltRepeatEntry,
  parseFiveU16Entry,
  parseKeyOverrideEntry,
  parseKeycode,
  parseLayerCount,
  parseLightingByte,
  parseMacroBufferSize,
  parseMacroCount,
  parseProtocolVersion,
  parseVialEncoder,
  parseVialRgbInfo,
  parseVialRgbMode,
  parseVialRgbSupported,
  toHex,
  ViaClient,
  VIA_USAGE_PAGE,
  type DynamicCounts,
  type HidDeviceLike,
  type VialKeyboardId,
} from "./viaClient";
import {
  decodeMacro,
  formatMacroActions,
  macroActionsToText,
  parseMacroText,
  serializeMacros,
} from "./macro";
import {
  parseLayoutDefinition,
  type ParsedDefinition,
} from "./layoutDefinition";
import { decompressLzmaAloneToString } from "./lzmaDecoder";
import { takePendingQmkConnection } from "./pendingDevice";

// Unified VIA/Vial editor page: one WebHID transport, VIA basics for any
// VIA-compatible board, Vial dynamic entries (tap dance, combos, key
// overrides, alt-repeat) unlocked when the firmware reports Vial support.

type TabId = "info" | "keymap" | "vial" | "lighting" | "encoders";

interface LightingState {
  backlightBrightness: number;
  backlightEffect: number;
  rgblightBrightness: number;
  rgblightEffect: number;
  rgblightSpeed: number;
  rgblightHue: number;
  rgblightSaturation: number;
  vialRgbMode: number;
  vialRgbSpeed: number;
  vialRgbHue: number;
  vialRgbSaturation: number;
  vialRgbValue: number;
  vialRgbSupported: number[];
  vialRgbMaxBrightness: number;
}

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

const SliderField = ({
  label,
  value,
  max = 255,
  onChange,
}: {
  label: string;
  value: number;
  max?: number;
  onChange: (value: number) => void;
}) => (
  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
    {label}
    <span className="flex items-center gap-2">
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-36 accent-primary"
      />
      <input
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="h-9 w-20 rounded-lg border border-base-content/15 bg-base-100 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      />
    </span>
  </label>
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
  const [macroDrafts, setMacroDrafts] = useState<string[]>([]);

  // Layout definition (Vial) state
  const [definition, setDefinition] = useState<ParsedDefinition | null>(null);
  const [definitionStatus, setDefinitionStatus] = useState<string>();

  // Lighting state
  const [lighting, setLighting] = useState<LightingState>({
    backlightBrightness: 0,
    backlightEffect: 0,
    rgblightBrightness: 0,
    rgblightEffect: 0,
    rgblightSpeed: 0,
    rgblightHue: 0,
    rgblightSaturation: 0,
    vialRgbMode: 0,
    vialRgbSpeed: 0,
    vialRgbHue: 0,
    vialRgbSaturation: 0,
    vialRgbValue: 0,
    vialRgbSupported: [],
    vialRgbMaxBrightness: 255,
  });
  const [lightingLoaded, setLightingLoaded] = useState(false);

  // Encoder state: [layer][index][direction(0=cw,1=ccw)]
  const [encoderCount, setEncoderCount] = useState(1);
  const [encoderLayer, setEncoderLayer] = useState(0);
  const [encoderValues, setEncoderValues] = useState<number[][][]>([]);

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

  const fetchDefinition = async (client: ViaClient) => {
    const compressed = await client.getDefinitionCompressed();
    if (compressed.length === 0) return null;
    const parsed = parseLayoutDefinition(
      JSON.parse(decompressLzmaAloneToString(compressed)) as unknown
    );
    if (parsed) {
      if (parsed.rows > 0) setRowsInput(parsed.rows);
      if (parsed.cols > 0) setColsInput(parsed.cols);
      setDefinition(parsed);
      setDefinitionStatus(
        `${parsed.name ?? "Firmware definition"}: ${parsed.keys.length} keys, ${parsed.encoders.length} encoders (true-shape layout)`
      );
      if (parsed.encoders.length > 0) {
        setEncoderCount(
          Math.max(...parsed.encoders.map((e) => e.index + 1))
        );
      }
    }
    return parsed;
  };

  const initializeClient = async (client: ViaClient) => {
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
    try {
      await fetchDefinition(client);
    } catch {
      // Definition fetch is best-effort; matrix entry remains.
    }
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

      await initializeClient(client);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the device. On Linux, make sure the raw HID interface is accessible (udev rules for QMK devices)."
      );
    }
  };

  useEffect(() => {
    const pending = takePendingQmkConnection();
    if (!pending) return;
    clientRef.current = pending.client;
    setDevice(pending.device);
    void initializeClient(pending.client).catch((err: unknown) =>
      setError(err instanceof Error ? err.message : "Failed to initialize device.")
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const disconnect = async () => {
    await clientRef.current?.disconnect();
    clientRef.current = null;
    setDevice(null);
    setInfo(null);
    setCounts(null);
    setKeymapData(null);
    setSelectedCell(null);
    setDefinition(null);
    setDefinitionStatus(undefined);
    setLightingLoaded(false);
    setEncoderValues([]);
    setMacroTexts([]);
    setMacroDrafts([]);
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
        const actions = segments.map((s) => decodeMacro(s, advanced));
        setMacroTexts(actions.map(formatMacroActions));
        setMacroDrafts(actions.map(macroActionsToText));
      } else {
        setMacroTexts([]);
        setMacroDrafts([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load macros.");
    } finally {
      setBusy(false);
    }
  };

  const saveMacros = async () => {
    const client = clientRef.current;
    if (!client || busy || macroBufferSize === null) return;
    setBusy(true);
    setError(undefined);
    try {
      const advanced = (info?.vial?.vialProtocol ?? 0) >= 2;
      const parsed = macroDrafts.map((draft) => parseMacroText(draft));
      const serialized = serializeMacros(parsed, advanced);
      if (serialized.length > macroBufferSize) {
        throw new Error(
          `Macros need ${serialized.length} bytes but the device buffer is ${macroBufferSize} bytes.`
        );
      }
      await client.setMacroBuffer(serialized);
      setMacroTexts(parsed.map(formatMacroActions));
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (some firmwares also require the keyboard to be unlocked before macro writes stick)`
          : "Failed to save macros."
      );
    } finally {
      setBusy(false);
    }
  };

  const loadLighting = async () => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    const readByte = async (id: number) => {
      try {
        return parseLightingByte(
          await client.request(buildLightingGet(id))
        );
      } catch {
        return 0;
      }
    };
    try {
      const next: LightingState = {
        backlightBrightness: await readByte(LIGHTING_IDS.backlightBrightness),
        backlightEffect: await readByte(LIGHTING_IDS.backlightEffect),
        rgblightBrightness: await readByte(LIGHTING_IDS.rgblightBrightness),
        rgblightEffect: await readByte(LIGHTING_IDS.rgblightEffect),
        rgblightSpeed: await readByte(LIGHTING_IDS.rgblightEffectSpeed),
        rgblightHue: 0,
        rgblightSaturation: 0,
        vialRgbMode: 0,
        vialRgbSpeed: 0,
        vialRgbHue: 0,
        vialRgbSaturation: 0,
        vialRgbValue: 0,
        vialRgbSupported: [],
        vialRgbMaxBrightness: 255,
      };
      try {
        const color = await client.request(
          buildLightingGet(LIGHTING_IDS.rgblightColor)
        );
        next.rgblightHue = color[2] ?? 0;
        next.rgblightSaturation = color[3] ?? 0;
      } catch {
        // rgblight unsupported on this board
      }
      try {
        const rgbInfo = parseVialRgbInfo(
          await client.request(buildLightingGet(LIGHTING_IDS.vialRgbInfo))
        );
        if (rgbInfo.version === 1) {
          next.vialRgbMaxBrightness = rgbInfo.maxBrightness;
          const mode = parseVialRgbMode(
            await client.request(buildLightingGet(LIGHTING_IDS.vialRgbMode))
          );
          next.vialRgbMode = mode.mode;
          next.vialRgbSpeed = mode.speed;
          next.vialRgbHue = mode.hue;
          next.vialRgbSaturation = mode.saturation;
          next.vialRgbValue = mode.value;
          const supported = new Set<number>([0]);
          let maxEffect = 0;
          for (let iter = 0; iter < 20; iter++) {
            const effects = parseVialRgbSupported(
              await client.request(buildVialRgbSupported(maxEffect))
            );
            if (effects.length === 0) break;
            for (const effect of effects) supported.add(effect);
            maxEffect = Math.max(...effects);
            if (maxEffect >= 0xffff) break;
          }
          next.vialRgbSupported = [...supported].sort((a, b) => a - b);
        }
      } catch {
        // VialRGB unsupported on this board
      }
      setLighting(next);
      setLightingLoaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load lighting.");
    } finally {
      setBusy(false);
    }
  };

  const applyLighting = async (
    sends: Array<() => Uint8Array>
  ) => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      for (const build of sends) await client.request(build());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply lighting.");
    } finally {
      setBusy(false);
    }
  };

  const loadEncoders = async () => {
    const client = clientRef.current;
    if (!client || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const layerTotal = info?.layerCount ?? keymapLayerCount;
      const values: number[][][] = [];
      for (let l = 0; l < layerTotal; l++) {
        const layerValues: number[][] = [];
        for (let idx = 0; idx < encoderCount; idx++) {
          if (info?.vial) {
            const parsed = parseVialEncoder(
              await client.request(buildVialGetEncoder(l, idx))
            );
            layerValues.push([parsed.cw, parsed.ccw]);
          } else {
            const cw = parseKeycode(
              await client.request(buildGetEncoder(l, idx, 0))
            );
            const ccw = parseKeycode(
              await client.request(buildGetEncoder(l, idx, 1))
            );
            layerValues.push([cw, ccw]);
          }
        }
        values.push(layerValues);
      }
      setEncoderValues(values);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load encoders."
      );
    } finally {
      setBusy(false);
    }
  };

  const saveEncoder = async (index: number, direction: number) => {
    const client = clientRef.current;
    if (!client || busy) return;
    const keycode = encoderValues[encoderLayer]?.[index]?.[direction];
    if (keycode === undefined) return;
    setBusy(true);
    setError(undefined);
    try {
      await client.request(
        info?.vial
          ? buildVialSetEncoder(encoderLayer, index, direction, keycode)
          : buildSetEncoder(encoderLayer, index, direction, keycode)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save encoder.");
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

  const definitionShape = useMemo(() => {
    if (!definition || !keymapData) return null;
    const layerData = keymapData[selectedLayer];
    if (!layerData) return null;
    const usable = definition.keys.filter(
      (k) => layerData[k.row]?.[k.col] !== undefined
    );
    if (usable.length === 0) return null;
    return {
      keys: usable,
      widthUnits: Math.max(...usable.map((k) => k.x + k.w)),
      heightUnits: Math.max(...usable.map((k) => k.y + k.h)),
    };
  }, [definition, keymapData, selectedLayer]);

  const [keymapView, setKeymapView] = useState<"grid" | "matrix">("grid");

  const matrixCells = useMemo(() => {
    if (definition && keymapData) {
      return definition.keys.filter(
        (k) => keymapData[selectedLayer]?.[k.row]?.[k.col] !== undefined
      );
    }
    const layerData = keymapData?.[selectedLayer];
    if (!layerData) return [];
    return layerData.flatMap((rowData, r) =>
      rowData.map((_, c) => ({ row: r, col: c }))
    );
  }, [definition, keymapData, selectedLayer]);

  const matrixPitchX = 44;
  const matrixPitchY = 38;
  const matrixPadX = 28;
  const matrixPadY = 24;
  const matrixDotX = (col: number) => matrixPadX + col * matrixPitchX + 20;
  const matrixDotY = (row: number) => matrixPadY + row * matrixPitchY + 16;
  const matrixCellsByRow = new Map<number, { row: number; col: number }[]>();
  const matrixCellsByCol = new Map<number, { row: number; col: number }[]>();
  for (const cell of matrixCells) {
    matrixCellsByRow.set(cell.row, [...(matrixCellsByRow.get(cell.row) ?? []), cell].sort((a, b) => a.col - b.col));
    matrixCellsByCol.set(cell.col, [...(matrixCellsByCol.get(cell.col) ?? []), cell].sort((a, b) => a.row - b.row));
  }
  const matrixWidth = matrixPadX + colsInput * matrixPitchX + 8;
  const matrixHeight = matrixPadY + rowsInput * matrixPitchY + 8;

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
              <button type="button" role="tab" aria-selected={tab === "lighting"} onClick={() => setTab("lighting")} className={tabButtonStyles(tab === "lighting")}>
                Lighting
              </button>
              <button type="button" role="tab" aria-selected={tab === "encoders"} onClick={() => setTab("encoders")} className={tabButtonStyles(tab === "encoders")}>
                Encoders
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
                  <button
                    type="button"
                    disabled={!device || !info?.vial || busy}
                    title={info?.vial ? "Fetch the layout definition stored in the firmware" : "Layout definitions need Vial firmware"}
                    onClick={() => {
                      const client = clientRef.current;
                      if (!client) return;
                      setBusy(true);
                      setError(undefined);
                      void fetchDefinition(client)
                        .then((parsed) => {
                          if (!parsed) {
                            setDefinitionStatus("Firmware returned no usable layout definition.");
                          }
                        })
                        .catch((err: unknown) =>
                          setError(err instanceof Error ? err.message : "Failed to fetch definition.")
                        )
                        .finally(() => setBusy(false));
                    }}
                    className={actionButtonStyles}
                  >
                    Fetch layout definition
                  </button>
                  <p className="max-w-md text-xs leading-5 text-base-content/55">
                    VIA does not report matrix size. Enter your board&apos;s
                    rows/cols (e.g. 5×14 for a 65% board), then read. Vial
                    boards can fetch their built-in definition to render the
                    true board shape.
                    {definitionStatus && (
                      <span className="mt-1 block font-medium text-primary">
                        {definitionStatus}
                      </span>
                    )}
                  </p>
                </div>

                {keymapData && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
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
                      <div className="flex gap-1" role="group" aria-label="Keymap view">
                        <button
                          type="button"
                          aria-pressed={keymapView === "grid"}
                          onClick={() => setKeymapView("grid")}
                          className={tabButtonStyles(keymapView === "grid")}
                        >
                          {definitionShape ? "Board shape" : "Matrix grid"}
                        </button>
                        <button
                          type="button"
                          aria-pressed={keymapView === "matrix"}
                          onClick={() => setKeymapView("matrix")}
                          className={tabButtonStyles(keymapView === "matrix")}
                        >
                          Matrix wiring
                        </button>
                      </div>
                    </div>

                    {keymapView === "matrix" ? (
                      <div className="overflow-x-auto pb-1">
                        <div
                          className="relative"
                          style={{ width: matrixWidth, height: matrixHeight }}
                          role="group"
                          aria-label="Matrix wiring diagram"
                        >
                          <svg
                            className="absolute inset-0"
                            width={matrixWidth}
                            height={matrixHeight}
                            aria-hidden="true"
                          >
                            {[...matrixCellsByRow.values()]
                              .filter((cells) => cells.length > 1)
                              .map((cells) => (
                                <line
                                  key={`row-${cells[0].row}`}
                                  x1={matrixDotX(cells[0].col)}
                                  y1={matrixDotY(cells[0].row)}
                                  x2={matrixDotX(cells[cells.length - 1].col)}
                                  y2={matrixDotY(cells[cells.length - 1].row)}
                                  stroke="#ef4444"
                                  strokeOpacity={0.75}
                                  strokeWidth={1.5}
                                />
                              ))}
                            {[...matrixCellsByCol.values()]
                              .filter((cells) => cells.length > 1)
                              .map((cells) => (
                                <polyline
                                  key={`col-${cells[0].col}`}
                                  points={cells
                                    .map(
                                      (cell) =>
                                        `${matrixDotX(cell.col)},${matrixDotY(cell.row)}`
                                    )
                                    .join(" ")}
                                  fill="none"
                                  stroke="#64748b"
                                  strokeOpacity={0.9}
                                  strokeWidth={1.5}
                                />
                              ))}
                            {matrixCells.map((cell) => (
                              <circle
                                key={`dot-${cell.row}-${cell.col}`}
                                cx={matrixDotX(cell.col)}
                                cy={matrixDotY(cell.row)}
                                r={3}
                                fill="#64748b"
                              />
                            ))}
                          </svg>
                          {Array.from({ length: colsInput }, (_, c) => (
                            <span
                              key={`ch-${c}`}
                              className="absolute text-center text-[11px] font-medium text-base-content/55"
                              style={{
                                left: matrixPadX + c * matrixPitchX,
                                top: 2,
                                width: 40,
                              }}
                            >
                              {c}
                            </span>
                          ))}
                          {Array.from({ length: rowsInput }, (_, r) => (
                            <span
                              key={`rh-${r}`}
                              className="absolute text-right text-[11px] font-medium text-base-content/55"
                              style={{
                                left: 0,
                                top: matrixPadY + r * matrixPitchY + 8,
                                width: 20,
                              }}
                            >
                              {r}
                            </span>
                          ))}
                          {matrixCells.map((cell) => {
                            const keycode =
                              keymapData[selectedLayer]?.[cell.row]?.[cell.col] ?? 0;
                            const selected =
                              selectedCell?.row === cell.row &&
                              selectedCell?.col === cell.col;
                            return (
                              <button
                                key={`${cell.row}-${cell.col}`}
                                type="button"
                                aria-pressed={selected}
                                aria-label={`Row ${cell.row} col ${cell.col}: ${decodeKeycode(keycode)}`}
                                title={`Row ${cell.row} col ${cell.col}: 0x${keycode.toString(16).padStart(4, "0")} ${decodeKeycode(keycode)}`}
                                onClick={() =>
                                  setSelectedCell({ row: cell.row, col: cell.col })
                                }
                                className={`absolute rounded-md border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                                  selected
                                    ? "border-primary bg-primary/20 ring-2 ring-primary"
                                    : "border-transparent hover:border-primary/60 hover:bg-primary/10"
                                }`}
                                style={{
                                  left: matrixPadX + cell.col * matrixPitchX,
                                  top: matrixPadY + cell.row * matrixPitchY,
                                  width: 40,
                                  height: 32,
                                }}
                              />
                            );
                          })}
                        </div>
                        <p className="mt-1 text-xs text-base-content/55">
                          Red lines are matrix rows; grey lines connect cells
                          in the same column. Click a cell to select that
                          key position.
                        </p>
                      </div>
                    ) : definitionShape ? (
                      <div className="overflow-x-auto pb-1">
                        <div
                          className="relative"
                          style={{
                            width: definitionShape.widthUnits * 56,
                            height: definitionShape.heightUnits * 56,
                          }}
                        >
                          {definitionShape.keys.map((defKey) => {
                            const keycode =
                              keymapData[selectedLayer]?.[defKey.row]?.[defKey.col] ?? 0;
                            const selected =
                              selectedCell?.row === defKey.row &&
                              selectedCell?.col === defKey.col;
                            return (
                              <button
                                key={`${defKey.row}-${defKey.col}`}
                                type="button"
                                aria-pressed={selected}
                                title={`Layer ${selectedLayer} row ${defKey.row} col ${defKey.col}: 0x${keycode.toString(16).padStart(4, "0")}`}
                                onClick={() =>
                                  setSelectedCell({ row: defKey.row, col: defKey.col })
                                }
                                className={`absolute flex items-center justify-center rounded-lg border px-1 text-center text-[11px] font-medium leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                                  selected
                                    ? "border-primary bg-primary text-primary-content"
                                    : "border-base-content/10 bg-base-100 text-base-content/75 hover:border-primary hover:text-primary"
                                }`}
                                style={{
                                  left: defKey.x * 56 + 3,
                                  top: defKey.y * 56 + 3,
                                  width: defKey.w * 56 - 6,
                                  height: defKey.h * 56 - 6,
                                }}
                              >
                                <span className="min-w-0 break-words">
                                  {decodeKeycode(keycode)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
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
                    )}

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

            {tab === "lighting" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" disabled={!device || busy} onClick={() => void loadLighting()} className={actionButtonStyles}>
                    Load lighting
                  </button>
                  <button
                    type="button"
                    disabled={!device || busy || !lightingLoaded}
                    onClick={() => void applyLighting([() => buildLightingSave()])}
                    className={actionButtonStyles}
                  >
                    Save lighting to EEPROM
                  </button>
                  <p className="max-w-lg text-xs leading-5 text-base-content/55">
                    Values are read from the device; unsupported groups stay
                    at zero. Apply sends the change immediately.
                  </p>
                </div>
                {!lightingLoaded ? (
                  <p className="rounded-xl border border-dashed border-base-content/20 px-4 py-6 text-center text-sm italic text-base-content/50">
                    Load lighting to read this board&apos;s backlight,
                    underglow, and VialRGB state.
                  </p>
                ) : (
                  <>
                    <section className="rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-sm">
                      <h3 className="text-sm font-semibold">Backlight</h3>
                      <div className="mt-3 flex flex-wrap items-end gap-4">
                        <SliderField label="Brightness" value={lighting.backlightBrightness} onChange={(v) => setLighting((s) => ({ ...s, backlightBrightness: v }))} />
                        <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                          Effect
                          <input type="number" min={0} max={255} value={lighting.backlightEffect} onChange={(e) => setLighting((s) => ({ ...s, backlightEffect: Number(e.target.value) || 0 }))} className={numberInputStyles} />
                        </label>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void applyLighting([
                              () => buildLightingSet(LIGHTING_IDS.backlightBrightness, [lighting.backlightBrightness]),
                              () => buildLightingSet(LIGHTING_IDS.backlightEffect, [lighting.backlightEffect]),
                            ])
                          }
                          className={actionButtonStyles}
                        >
                          Apply backlight
                        </button>
                      </div>
                    </section>
                    <section className="rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-sm">
                      <h3 className="text-sm font-semibold">RGBlight (underglow)</h3>
                      <div className="mt-3 flex flex-wrap items-end gap-4">
                        <SliderField label="Brightness" value={lighting.rgblightBrightness} onChange={(v) => setLighting((s) => ({ ...s, rgblightBrightness: v }))} />
                        <SliderField label="Effect speed" value={lighting.rgblightSpeed} onChange={(v) => setLighting((s) => ({ ...s, rgblightSpeed: v }))} />
                        <SliderField label="Hue" value={lighting.rgblightHue} onChange={(v) => setLighting((s) => ({ ...s, rgblightHue: v }))} />
                        <SliderField label="Saturation" value={lighting.rgblightSaturation} onChange={(v) => setLighting((s) => ({ ...s, rgblightSaturation: v }))} />
                        <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                          Effect
                          <input type="number" min={0} max={255} value={lighting.rgblightEffect} onChange={(e) => setLighting((s) => ({ ...s, rgblightEffect: Number(e.target.value) || 0 }))} className={numberInputStyles} />
                        </label>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void applyLighting([
                              () => buildLightingSet(LIGHTING_IDS.rgblightBrightness, [lighting.rgblightBrightness]),
                              () => buildLightingSet(LIGHTING_IDS.rgblightEffect, [lighting.rgblightEffect]),
                              () => buildLightingSet(LIGHTING_IDS.rgblightEffectSpeed, [lighting.rgblightSpeed]),
                              () => buildLightingSet(LIGHTING_IDS.rgblightColor, [lighting.rgblightHue, lighting.rgblightSaturation]),
                            ])
                          }
                          className={actionButtonStyles}
                        >
                          Apply underglow
                        </button>
                      </div>
                    </section>
                    <section className="rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-sm">
                      <h3 className="text-sm font-semibold">VialRGB</h3>
                      <div className="mt-3 flex flex-wrap items-end gap-4">
                        <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                          Effect
                          {lighting.vialRgbSupported.length > 1 ? (
                            <select
                              value={lighting.vialRgbMode}
                              onChange={(e) => setLighting((s) => ({ ...s, vialRgbMode: Number(e.target.value) || 0 }))}
                              className="h-9 rounded-lg border border-base-content/15 bg-base-100 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                            >
                              {lighting.vialRgbSupported.map((effect) => (
                                <option key={effect} value={effect}>
                                  Effect {effect}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input type="number" min={0} value={lighting.vialRgbMode} onChange={(e) => setLighting((s) => ({ ...s, vialRgbMode: Number(e.target.value) || 0 }))} className={numberInputStyles} />
                          )}
                        </label>
                        <SliderField label="Speed" value={lighting.vialRgbSpeed} onChange={(v) => setLighting((s) => ({ ...s, vialRgbSpeed: v }))} />
                        <SliderField label="Hue" value={lighting.vialRgbHue} onChange={(v) => setLighting((s) => ({ ...s, vialRgbHue: v }))} />
                        <SliderField label="Saturation" value={lighting.vialRgbSaturation} onChange={(v) => setLighting((s) => ({ ...s, vialRgbSaturation: v }))} />
                        <SliderField label="Value (brightness)" max={lighting.vialRgbMaxBrightness || 255} value={lighting.vialRgbValue} onChange={(v) => setLighting((s) => ({ ...s, vialRgbValue: v }))} />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void applyLighting([
                              () =>
                                buildVialRgbSetMode(
                                  lighting.vialRgbMode,
                                  lighting.vialRgbSpeed,
                                  lighting.vialRgbHue,
                                  lighting.vialRgbSaturation,
                                  lighting.vialRgbValue
                                ),
                            ])
                          }
                          className={actionButtonStyles}
                        >
                          Apply VialRGB
                        </button>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-base-content/55">
                        Max brightness reported by firmware:{" "}
                        {lighting.vialRgbMaxBrightness}. Supported effects:{" "}
                        {lighting.vialRgbSupported.length > 0
                          ? lighting.vialRgbSupported.join(", ")
                          : "none reported (VialRGB unsupported?)"}
                        .
                      </p>
                    </section>
                  </>
                )}
              </div>
            )}

            {tab === "encoders" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-end gap-2">
                  <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                    Encoder count
                    <input type="number" min={1} max={8} value={encoderCount} onChange={(e) => setEncoderCount(Math.max(1, Number(e.target.value) || 1))} className={numberInputStyles} />
                  </label>
                  <button type="button" disabled={!device || busy} onClick={() => void loadEncoders()} className={actionButtonStyles}>
                    Load encoders
                  </button>
                  <p className="max-w-md text-xs leading-5 text-base-content/55">
                    {info?.vial
                      ? "Uses Vial encoder commands."
                      : "Uses standard VIA encoder commands (0x14/0x15)."}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1" role="tablist" aria-label="Encoder layers">
                  {Array.from({ length: keymapLayerCount }, (_, l) => (
                    <button
                      key={l}
                      type="button"
                      role="tab"
                      aria-selected={encoderLayer === l}
                      onClick={() => setEncoderLayer(l)}
                      className={tabButtonStyles(encoderLayer === l)}
                    >
                      Layer {l}
                    </button>
                  ))}
                </div>
                {encoderValues.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-base-content/20 px-4 py-6 text-center text-sm italic text-base-content/50">
                    Load encoders to read each encoder&apos;s clockwise and
                    counter-clockwise keycodes per layer.
                  </p>
                ) : (
                  (encoderValues[encoderLayer] ?? []).map((pair, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-end gap-3 rounded-2xl border border-base-content/10 bg-base-200 px-4 py-3 shadow-sm"
                    >
                      <span className="pb-2 text-sm font-semibold">Encoder {idx}</span>
                      {(
                        [
                          { dir: 0, label: "Clockwise" },
                          { dir: 1, label: "Counter-clockwise" },
                        ] as const
                      ).map(({ dir, label }) => {
                        const value = pair[dir] ?? 0;
                        return (
                          <span key={dir} className="flex items-end gap-2">
                            <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                              {label}
                              <input
                                key={`${encoderLayer}-${idx}-${dir}-${value}`}
                                defaultValue={`0x${value.toString(16)}`}
                                onBlur={(e) => {
                                  const parsed = parseKeycodeInput(e.target.value);
                                  if (parsed !== undefined) {
                                    setEncoderValues((prev) =>
                                      prev.map((layerValues, li) =>
                                        li === encoderLayer
                                          ? layerValues.map((p, pi) =>
                                              pi === idx
                                                ? p.map((field, fi) => (fi === dir ? parsed : field))
                                                : p
                                            )
                                          : layerValues
                                      )
                                    );
                                  }
                                }}
                                className="h-9 w-28 rounded-lg border border-base-content/15 bg-base-100 px-2 font-mono text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                              />
                              <span className="font-normal text-base-content/50">
                                {decodeKeycode(value)}
                              </span>
                            </label>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void saveEncoder(idx, dir)}
                              className={actionButtonStyles}
                            >
                              Save
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  ))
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
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!device || busy}
                        onClick={() => void loadMacros()}
                        className={actionButtonStyles}
                      >
                        Load macros
                      </button>
                      <button
                        type="button"
                        disabled={!device || busy || macroDrafts.length === 0}
                        onClick={() => void saveMacros()}
                        className="inline-flex h-9 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-content transition hover:opacity-90 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        Save macros
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-base-content/55">
                    Edit as text plus tokens like {"{TAP:A}"}, {"{DOWN:LShift}"},{" "}
                    {"{UP:LShift}"}, {"{DELAY:100}"}. Keys accept labels (A,
                    Enter) or hex (0x04). Some firmwares require the keyboard
                    unlocked (hold the unlock keys shown by Vial) before
                    macro writes stick.
                  </p>
                  {macroDrafts.length === 0 ? (
                    <p className="py-3 text-sm italic text-base-content/50">
                      {macroCount === null
                        ? "Load to decode and edit the device macro buffer."
                        : "No macros stored on this device."}
                    </p>
                  ) : (
                    <ol className="mt-2 flex flex-col gap-2">
                      {macroDrafts.map((draft, i) => {
                        let preview = "";
                        let previewError = "";
                        try {
                          preview = formatMacroActions(parseMacroText(draft));
                        } catch (err) {
                          previewError =
                            err instanceof Error ? err.message : "Parse error";
                        }
                        return (
                          <li
                            key={i}
                            className="rounded-lg border border-base-content/10 bg-base-100 px-3 py-2"
                          >
                            <span className="font-mono text-xs font-semibold text-primary">
                              M{i}
                            </span>{" "}
                            <span className="font-mono text-xs text-base-content/45">
                              {macroTexts[i] ?? ""}
                            </span>
                            <textarea
                              value={draft}
                              rows={2}
                              aria-label={`Macro ${i}`}
                              onChange={(e) =>
                                setMacroDrafts((prev) =>
                                  prev.map((d, j) =>
                                    j === i ? e.target.value : d
                                  )
                                )
                              }
                              className="mt-1.5 w-full rounded-lg border border-base-content/15 bg-base-200 px-2 py-1.5 font-mono text-xs leading-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                            />
                            {previewError ? (
                              <p className="mt-1 text-xs text-red-500">
                                {previewError}
                              </p>
                            ) : (
                              preview && (
                                <p className="mt-1 font-mono text-[11px] leading-4 text-base-content/50 [overflow-wrap:anywhere]">
                                  {preview}
                                </p>
                              )
                            )}
                          </li>
                        );
                      })}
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
