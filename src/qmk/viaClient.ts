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
}
