import { create_rpc_connection } from "@zmkfirmware/zmk-studio-ts-client";
import { connect as serialConnect } from "@zmkfirmware/zmk-studio-ts-client/transport/serial";
import { UserCancelledError } from "@zmkfirmware/zmk-studio-ts-client/transport/errors";

import { call_rpc } from "../rpc/logging";
import {
  buildGetProtocolVersion,
  getWebHid,
  parseProtocolVersion,
  ViaClient,
  VIA_USAGE_PAGE,
  type VialKeyboardId,
} from "../qmk/viaClient";

export type DetectionKind =
  | "vial"
  | "via"
  | "zmk"
  | "not-zmk"
  | "cancelled"
  | "unsupported"
  | "error";

export interface DetectionResult {
  kind: DetectionKind;
  title: string;
  detail: string;
  /** Connected VIA/Vial client, kept open for handoff to the editor. */
  client?: ViaClient;
  device?: import("../qmk/viaClient").HidDeviceLike;
}

export const classifyViaDevice = (
  vial: VialKeyboardId | null
): "vial" | "via" => (vial && vial.vialProtocol > 0 ? "vial" : "via");

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const probeWebHidVia = async (): Promise<DetectionResult> => {
  const hid = getWebHid();
  if (!hid) {
    return {
      kind: "unsupported",
      title: "WebHID unavailable",
      detail:
        "This browser cannot probe VIA devices. Use Chrome or Edge on desktop.",
    };
  }

  let client: ViaClient | undefined;
  try {
    const [selected] = await hid.requestDevice({
      filters: [{ usagePage: VIA_USAGE_PAGE }],
    });
    if (!selected) {
      return {
        kind: "cancelled",
        title: "WebHID probe cancelled",
        detail: "No device was selected.",
      };
    }
    client = new ViaClient(selected);
    await client.connect();
    const response = await client.request(buildGetProtocolVersion(), 1500);
    const version = parseProtocolVersion(response);
    const viaProtocol = (version.major << 8) | version.minor;
    const vial = await client.getVialInfo();
    const kind = classifyViaDevice(vial);
    return {
      kind,
      title:
        kind === "vial"
          ? "Vial keyboard detected"
          : "VIA keyboard detected",
      detail:
        kind === "vial" && vial
          ? `${selected.productName ?? "Device"} — Vial protocol ${vial.vialProtocol}, VIA 0x${viaProtocol.toString(16).padStart(4, "0")}, keyboard ${vial.keyboardIdHex}.`
          : `${selected.productName ?? "Device"} — VIA protocol 0x${viaProtocol.toString(16).padStart(4, "0")} (no Vial extensions).`,
      client,
      device: selected,
    };
  } catch (error) {
    await client?.disconnect().catch(() => undefined);
    if (
      error instanceof DOMException &&
      error.name === "NotFoundError"
    ) {
      return {
        kind: "cancelled",
        title: "WebHID probe cancelled",
        detail: "No device was selected.",
      };
    }
    return {
      kind: "error",
      title: "WebHID probe failed",
      detail: errorMessage(error),
    };
  }
};

export const probeZmkSerial = async (
  timeoutMs = 6000
): Promise<DetectionResult> => {
  if (!("serial" in navigator)) {
    return {
      kind: "unsupported",
      title: "Web Serial unavailable",
      detail:
        "This browser cannot probe ZMK devices over USB. Use Chrome or Edge on desktop.",
    };
  }

  let transport: Awaited<ReturnType<typeof serialConnect>> | undefined;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    try {
      transport = await serialConnect();
    } catch (error) {
      if (error instanceof UserCancelledError) {
        return {
          kind: "cancelled",
          title: "USB probe cancelled",
          detail: "No serial port was selected.",
        };
      }
      throw error;
    }

    const rpc = await create_rpc_connection(transport, {
      signal: controller.signal,
    });
    const response = await call_rpc(rpc, { core: { getDeviceInfo: true } });
    const name = response.core?.getDeviceInfo?.name;
    if (!name) {
      return {
        kind: "not-zmk",
        title: "Not a ZMK device",
        detail:
          "The selected serial device answered without ZMK Studio device info.",
      };
    }
    return {
      kind: "zmk",
      title: "ZMK keyboard detected",
      detail: `${name} — use the USB connection above to open it in the ZMK editor.`,
    };
  } catch (error) {
    if (error instanceof UserCancelledError) {
      return {
        kind: "cancelled",
        title: "USB probe cancelled",
        detail: "No serial port was selected.",
      };
    }
    return {
      kind: "not-zmk",
      title: "No ZMK handshake",
      detail: `The selected serial device did not answer the ZMK Studio handshake (${errorMessage(error)}). It may not run ZMK Studio firmware.`,
    };
  } finally {
    clearTimeout(timeout);
    controller.abort();
    try {
      transport?.abortController.abort(
        new Error("Detection probe finished.")
      );
    } catch {
      // Transport already closed.
    }
  }
};
