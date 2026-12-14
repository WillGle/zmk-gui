import { useRef, useState } from "react";
import {
  ArrowLeft,
  Cable,
  Unplug,
} from "lucide-react";

import { ThemePicker } from "../theme/ThemePicker";
import {
  buildGetKeyboardValue,
  buildGetKeycode,
  buildGetLayerCount,
  buildGetProtocolVersion,
  getWebHid,
  parseKeycode,
  parseLayerCount,
  parseProtocolVersion,
  toHex,
  ViaClient,
  VIA_USAGE_PAGE,
  type HidDeviceLike,
} from "./viaClient";

interface ProbeEntry {
  label: string;
  requestHex: string;
  responseHex: string;
  decoded: string;
}

// IDs from QMK's via_keyboard_value_id (quantum/via.h).
const KEYBOARD_VALUE_IDS: ReadonlyArray<{ id: number; label: string }> = [
  { id: 1, label: "Uptime" },
  { id: 2, label: "Layout options" },
  { id: 3, label: "Switch matrix state" },
  { id: 4, label: "Firmware version" },
];

export const QmkProbePage = () => {
  const supported = getWebHid() !== undefined;
  const clientRef = useRef<ViaClient | null>(null);
  const [device, setDevice] = useState<HidDeviceLike | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [entries, setEntries] = useState<ProbeEntry[]>([]);
  const [layer, setLayer] = useState(0);
  const [row, setRow] = useState(0);
  const [col, setCol] = useState(0);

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
    setError(undefined);
  };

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

  const actionButtonStyles =
    "inline-flex h-9 items-center gap-1.5 rounded-lg border border-base-content/15 bg-base-100 px-3 text-sm font-medium transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";
  const numberInputStyles =
    "h-9 w-16 rounded-lg border border-base-content/15 bg-base-100 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

  return (
    <div className="h-full overflow-y-auto bg-base-300 text-base-content">
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col gap-4 p-4">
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
          <h1 className="text-xl font-semibold">QMK / VIA probe</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-base-content/65">
            Phase 0 (read-only): connect a VIA-compatible keyboard over
            WebHID and read its protocol version, keyboard info, layer
            count, and individual keycodes. Nothing is written to the
            device. Requires Chrome or Edge; on Linux the raw HID
            interface must be accessible (QMK udev rules).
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

            <div className="flex flex-wrap items-end gap-2">
              <button
                type="button"
                disabled={!device || busy}
                onClick={() =>
                  void run("Protocol version", buildGetProtocolVersion, (d) => {
                    const v = parseProtocolVersion(d);
                    const value = (v.major << 8) | v.minor;
                    return `VIA protocol 0x${value
                      .toString(16)
                      .padStart(4, "0")} (${value})`;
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
                        : `0x${(
                            (((d[2] ?? 0) << 24) |
                              ((d[3] ?? 0) << 16) |
                              ((d[4] ?? 0) << 8) |
                              (d[5] ?? 0)) >>>
                              0
                          )
                            .toString(16)
                            .padStart(8, "0")}`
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
                  void run(
                    "Layer count",
                    buildGetLayerCount,
                    (d) => `${parseLayerCount(d)} layers`
                  )
                }
                className={actionButtonStyles}
              >
                Read layer count
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                Layer
                <input
                  type="number"
                  min={0}
                  value={layer}
                  onChange={(e) => setLayer(Number(e.target.value))}
                  className={numberInputStyles}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                Row
                <input
                  type="number"
                  min={0}
                  value={row}
                  onChange={(e) => setRow(Number(e.target.value))}
                  className={numberInputStyles}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-base-content/60">
                Col
                <input
                  type="number"
                  min={0}
                  value={col}
                  onChange={(e) => setCol(Number(e.target.value))}
                  className={numberInputStyles}
                />
              </label>
              <button
                type="button"
                disabled={!device || busy}
                onClick={() =>
                  void run(
                    `Keycode L${layer} R${row} C${col}`,
                    () => buildGetKeycode(layer, row, col),
                    (d) =>
                      `0x${parseKeycode(d).toString(16).padStart(4, "0")}`
                  )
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
                  <div
                    key={`${index}-${entry.label}`}
                    className="rounded-xl border border-base-content/10 bg-base-200 px-4 py-3 shadow-sm"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-sm font-semibold">{entry.label}</h2>
                      <span className="font-mono text-sm font-bold text-primary">
                        {entry.decoded}
                      </span>
                    </div>
                    <p className="mt-1 break-all font-mono text-xs leading-5 text-base-content/60">
                      → {entry.requestHex}
                    </p>
                    <p className="break-all font-mono text-xs leading-5 text-base-content/60">
                      ← {entry.responseHex}
                    </p>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
