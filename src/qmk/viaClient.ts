// Minimal VIA protocol client over WebHID (Phase 0: read-only probe).
//
// VIA devices expose a raw HID interface (usage page 0xFF60) carrying
// fixed-size 32-byte reports. This module builds the read commands used
// by the probe page and matches responses to requests. Pure builders are
// exported separately so their byte layout can be verified without
// hardware.

export const VIA_REPORT_SIZE = 32;
export const VIA_USAGE_PAGE = 0xff60;

const CMD_GET_PROTOCOL_VERSION = 0x01;
const CMD_GET_KEYBOARD_VALUE = 0x02;
const CMD_GET_KEYCODE = 0x04;
// NOTE: 0x11 is dynamic_keymap_get_layer_count in QMK's via.h. The
// Phase 0 probe mistakenly used 0x06, which is dynamic_keymap_reset.
const CMD_GET_LAYER_COUNT = 0x11;

export const buildReport = (bytes: readonly number[]): Uint8Array => {
  const report = new Uint8Array(VIA_REPORT_SIZE);
  report.set(bytes.slice(0, VIA_REPORT_SIZE));
  return report;
};

export const buildGetProtocolVersion = () =>
  buildReport([CMD_GET_PROTOCOL_VERSION]);

export const buildGetKeyboardValue = (valueId: number) =>
  buildReport([CMD_GET_KEYBOARD_VALUE, valueId]);

export const buildGetLayerCount = () => buildReport([CMD_GET_LAYER_COUNT]);

export const buildGetKeycode = (layer: number, row: number, col: number) =>
  buildReport([CMD_GET_KEYCODE, layer, row, col]);

export const parseProtocolVersion = (data: Uint8Array) => ({
  major: data[1] ?? 0,
  minor: data[2] ?? 0,
});

export const parseLayerCount = (data: Uint8Array) => data[1] ?? 0;

export const parseKeycode = (data: Uint8Array) =>
  ((data[4] ?? 0) << 8) | (data[5] ?? 0);

const CMD_SET_KEYCODE = 0x05;
const CMD_MACRO_GET_COUNT = 0x0c;
const CMD_MACRO_GET_BUFFER_SIZE = 0x0d;
const CMD_MACRO_GET_BUFFER = 0x0e;
const CMD_KEYMAP_GET_BUFFER = 0x12;

export const BUFFER_CHUNK_SIZE = 28;

export const buildSetKeycode = (
  layer: number,
  row: number,
  col: number,
  keycode: number
) =>
  buildReport([
    CMD_SET_KEYCODE,
    layer,
    row,
    col,
    (keycode >> 8) & 0xff,
    keycode & 0xff,
  ]);

export const buildGetBuffer = (offset: number, size: number) =>
  buildReport([
    CMD_KEYMAP_GET_BUFFER,
    (offset >> 8) & 0xff,
    offset & 0xff,
    size,
  ]);

export const parseBufferPayload = (data: Uint8Array, size: number) =>
  data.slice(4, 4 + size);

export const buildMacroGetCount = () => buildReport([CMD_MACRO_GET_COUNT]);

export const parseMacroCount = (data: Uint8Array) => data[1] ?? 0;

export const buildMacroGetBufferSize = () =>
  buildReport([CMD_MACRO_GET_BUFFER_SIZE]);

export const parseMacroBufferSize = (data: Uint8Array) =>
  ((data[1] ?? 0) << 8) | (data[2] ?? 0);

export const buildMacroGetBuffer = (offset: number, size: number) =>
  buildReport([
    CMD_MACRO_GET_BUFFER,
    (offset >> 8) & 0xff,
    offset & 0xff,
    size,
  ]);

// --- Vial extensions ---------------------------------------------------
// All Vial commands are prefixed with 0xFE; the second byte selects the
// Vial sub-command. Detection: [0xFE, 0x00] returns the Vial protocol
// version (u32 LE) and keyboard id (u64 LE) at the start of the report.

const VIAL_PREFIX = 0xfe;
const VIAL_GET_KEYBOARD_ID = 0x00;
const VIAL_DYNAMIC_ENTRY_OP = 0x0d;

export const DYNAMIC_OP = {
  getNumberOfEntries: 0x00,
  tapDanceGet: 0x01,
  tapDanceSet: 0x02,
  comboGet: 0x03,
  comboSet: 0x04,
  keyOverrideGet: 0x05,
  keyOverrideSet: 0x06,
  altRepeatGet: 0x07,
  altRepeatSet: 0x08,
} as const;

export const buildVialGetKeyboardId = () =>
  buildReport([VIAL_PREFIX, VIAL_GET_KEYBOARD_ID]);

export interface VialKeyboardId {
  vialProtocol: number;
  keyboardIdHex: string;
}

export const parseVialKeyboardId = (data: Uint8Array): VialKeyboardId => {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const vialProtocol = data.length >= 4 ? view.getUint32(0, true) : 0;
  const keyboardId =
    data.length >= 12 ? view.getBigUint64(4, true) : 0n;
  return {
    vialProtocol,
    keyboardIdHex: `0x${keyboardId.toString(16).padStart(16, "0")}`,
  };
};

export const buildDynamicGetCounts = () =>
  buildReport([VIAL_PREFIX, VIAL_DYNAMIC_ENTRY_OP, DYNAMIC_OP.getNumberOfEntries]);

export interface DynamicCounts {
  tapDance: number;
  combo: number;
  keyOverride: number;
  altRepeat: number;
  featuresByte: number;
}

export const parseDynamicCounts = (data: Uint8Array): DynamicCounts => ({
  tapDance: data[0] ?? 0,
  combo: data[1] ?? 0,
  keyOverride: data[2] ?? 0,
  altRepeat: data[3] ?? 0,
  featuresByte: data[data.length - 1] ?? 0,
});

export const buildDynamicGet = (op: number, index: number) =>
  buildReport([VIAL_PREFIX, VIAL_DYNAMIC_ENTRY_OP, op, index]);

export const buildDynamicSet = (
  op: number,
  index: number,
  payload: readonly number[]
) => buildReport([VIAL_PREFIX, VIAL_DYNAMIC_ENTRY_OP, op, index, ...payload]);

const u16le = (data: Uint8Array, offset: number) =>
  (data[offset] ?? 0) | ((data[offset + 1] ?? 0) << 8);

const packU16le = (values: readonly number[]): number[] =>
  values.flatMap((v) => [v & 0xff, (v >> 8) & 0xff]);

/** Five little-endian u16 fields (tap dance and combo entries). */
export const parseFiveU16Entry = (data: Uint8Array): number[] =>
  [1, 3, 5, 7, 9].map((offset) => u16le(data, offset));

export const packFiveU16Entry = (values: readonly number[]): number[] =>
  packU16le(values.slice(0, 5));

/** Key override: trigger, replacement, layers (u16 LE), then 4 option bytes. */
export const parseKeyOverrideEntry = (data: Uint8Array): number[] => [
  u16le(data, 1),
  u16le(data, 3),
  u16le(data, 5),
  data[7] ?? 0,
  data[8] ?? 0,
  data[9] ?? 0,
  data[10] ?? 0,
];

export const packKeyOverrideEntry = (values: readonly number[]): number[] => [
  ...packU16le(values.slice(0, 3)),
  values[3] ?? 0,
  values[4] ?? 0,
  values[5] ?? 0,
  values[6] ?? 0,
];

/** Alt-repeat: keycode, alt keycode (u16 LE), allowed mods + options bytes. */
export const parseAltRepeatEntry = (data: Uint8Array): number[] => [
  u16le(data, 1),
  u16le(data, 3),
  data[5] ?? 0,
  data[6] ?? 0,
];

export const packAltRepeatEntry = (values: readonly number[]): number[] => [
  ...packU16le(values.slice(0, 2)),
  values[2] ?? 0,
  values[3] ?? 0,
];

export const toHex = (bytes: Iterable<number>) =>
  [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(" ");

// Minimal WebHID typings (not part of the standard TS DOM lib).
export interface HidInputReportEvent {
  data: DataView;
}

export interface HidDeviceLike {
  opened: boolean;
  vendorId?: number;
  productId?: number;
  productName?: string;
  open: () => Promise<void>;
  close: () => Promise<void>;
  sendReport: (reportId: number, data: Uint8Array) => Promise<void>;
  addEventListener: (
    type: "inputreport",
    listener: (event: HidInputReportEvent) => void
  ) => void;
  removeEventListener: (
    type: "inputreport",
    listener: (event: HidInputReportEvent) => void
  ) => void;
}

export interface HidLike {
  requestDevice: (options: {
    filters: { usagePage: number }[];
  }) => Promise<HidDeviceLike[]>;
}

export const getWebHid = (): HidLike | undefined =>
  (navigator as unknown as { hid?: HidLike }).hid;

interface PendingRequest {
  command: number;
  resolve: (data: Uint8Array) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class ViaClient {
  private device: HidDeviceLike;
  private pending: PendingRequest[] = [];
  private onInputReport = (event: HidInputReportEvent) => {
    const data = new Uint8Array(
      event.data.buffer,
      event.data.byteOffset,
      event.data.byteLength
    );
    const command = data[0] ?? -1;
    const index = this.pending.findIndex((p) => p.command === command);
    if (index >= 0) {
      const [request] = this.pending.splice(index, 1);
      clearTimeout(request.timer);
      request.resolve(new Uint8Array(data));
    }
  };

  constructor(device: HidDeviceLike) {
    this.device = device;
  }

  async connect() {
    if (!this.device.opened) await this.device.open();
    this.device.addEventListener("inputreport", this.onInputReport);
  }

  async disconnect() {
    this.device.removeEventListener("inputreport", this.onInputReport);
    for (const request of this.pending.splice(0)) {
      clearTimeout(request.timer);
      request.reject(new Error("Disconnected while waiting for a response."));
    }
    if (this.device.opened) await this.device.close();
  }

  async request(command: Uint8Array, timeoutMs = 1500): Promise<Uint8Array> {
    const response = new Promise<Uint8Array>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending = this.pending.filter((p) => p.timer !== timer);
        reject(
          new Error(
            `Timed out waiting for response to command 0x${(
              command[0] ?? 0
            ).toString(16)}.`
          )
        );
      }, timeoutMs);
      this.pending.push({ command: command[0] ?? -1, resolve, reject, timer });
    });
    await this.device.sendReport(0, command);
    return response;
  }

  /** Returns Vial identification, or null for a VIA-only device. */
  async getVialInfo(): Promise<VialKeyboardId | null> {
    try {
      const data = await this.request(buildVialGetKeyboardId(), 900);
      const info = parseVialKeyboardId(data);
      return info.vialProtocol > 0 ? info : null;
    } catch {
      return null;
    }
  }

  async getDynamicCounts(): Promise<DynamicCounts> {
    const data = await this.request(buildDynamicGetCounts());
    return parseDynamicCounts(data);
  }

  async getDynamicEntry(op: number, index: number): Promise<Uint8Array> {
    const data = await this.request(buildDynamicGet(op, index));
    if ((data[0] ?? -1) !== 0) {
      throw new Error(
        `Device reported an error reading dynamic entry ${index}.`
      );
    }
    return data;
  }

  async setDynamicEntry(
    op: number,
    index: number,
    payload: readonly number[]
  ): Promise<void> {
    await this.request(buildDynamicSet(op, index, payload));
  }

  async readBuffer(
    totalSize: number,
    buildChunk: (offset: number, size: number) => Uint8Array
  ): Promise<Uint8Array> {
    const chunks: Uint8Array[] = [];
    for (let offset = 0; offset < totalSize; offset += BUFFER_CHUNK_SIZE) {
      const size = Math.min(BUFFER_CHUNK_SIZE, totalSize - offset);
      const data = await this.request(buildChunk(offset, size));
      chunks.push(parseBufferPayload(data, size));
    }
    const out = new Uint8Array(totalSize);
    let position = 0;
    for (const chunk of chunks) {
      out.set(chunk, position);
      position += chunk.length;
    }
    return out;
  }

  async getKeymapBuffer(layers: number, rows: number, cols: number) {
    return this.readBuffer(layers * rows * cols * 2, buildGetBuffer);
  }

  async getMacroBuffer(size: number) {
    return this.readBuffer(size, buildMacroGetBuffer);
  }
}
