import { useEffect, useState } from "react";
import {
  Bluetooth,
  Cable,
  Check,
  ChevronRight,
  Info,
  Keyboard,
  Loader2,
  Search,
  ShieldCheck,
  Usb,
} from "lucide-react";

import type { RpcTransport } from "@zmkfirmware/zmk-studio-ts-client/transport/index";
import { UserCancelledError } from "@zmkfirmware/zmk-studio-ts-client/transport/errors";
import { AppFooter } from "./AppFooter";
import { ExternalLink } from "./misc/ExternalLink";
import { ThemePicker } from "./theme/ThemePicker";
import {
  probeWebHidVia,
  probeZmkSerial,
  type DetectionResult,
} from "./landing/deviceDetection";
import { stashPendingQmkConnection } from "./qmk/pendingDevice";

export type TransportFactory = {
  label: string;
  kind?: "usb" | "ble";
  description?: string;
  connect: () => Promise<RpcTransport>;
};

export interface ConnectScreenProps {
  transports: TransportFactory[];
  onTransportCreated: (transport: RpcTransport) => void;
  error?: string;
  connecting?: boolean;
  onClearError?: () => void;
  onShowAbout?: () => void;
  onShowLicenseNotice?: () => void;
}

const transportIcon = (kind: TransportFactory["kind"]) => {
  switch (kind) {
    case "usb":
      return Usb;
    case "ble":
      return Bluetooth;
    default:
      return Cable;
  }
};

function TransportChoices({
  transports,
  onTransportCreated,
  connecting,
  onClearError,
  onLocalError,
}: ConnectScreenProps & { onLocalError: (message?: string) => void }) {
  const [selectedTransport, setSelectedTransport] = useState<
    TransportFactory | undefined
  >(undefined);

  useEffect(() => {
    if (!selectedTransport) return;

    let ignore = false;

    async function connectTransport() {
      try {
        const transport = await selectedTransport!.connect();
        if (!ignore) {
          onTransportCreated(transport);
          setSelectedTransport(undefined);
        }
      } catch (error) {
        if (!ignore) {
          console.error(error);
          if (
            error instanceof Error &&
            !(error instanceof UserCancelledError)
          ) {
            onLocalError(error.message);
          }
          setSelectedTransport(undefined);
        }
      }
    }

    connectTransport();

    return () => {
      ignore = true;
    };
  }, [selectedTransport, onTransportCreated, onLocalError]);

  const busy = connecting || !!selectedTransport;

  return (
    <div className="flex flex-col gap-3">
      {transports.map((transport) => {
        const Icon = transportIcon(transport.kind);
        const waiting = selectedTransport === transport;

        return (
          <button
            key={transport.label}
            type="button"
            disabled={busy}
            className="group flex w-full items-center gap-3 rounded-xl border border-base-content/15 bg-base-200/60 p-3 text-left transition hover:border-primary hover:bg-base-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              onClearError?.();
              onLocalError(undefined);
              setSelectedTransport(transport);
            }}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-base-100 text-primary shadow-sm">
              {waiting ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Icon className="size-5" aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{transport.label}</span>
              <span className="mt-0.5 block text-sm leading-5 text-base-content/65">
                {transport.description ??
                  "Connect to your keyboard to start editing."}
              </span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-base-content/40 transition group-hover:translate-x-0.5 group-hover:text-primary"
              aria-hidden="true"
            />
          </button>
        );
      })}
      <p className="text-xs leading-5 text-base-content/60">
        Your browser may ask you to choose a device or grant permission before
        the editor opens.
      </p>
    </div>
  );
}

function DeviceDetectionPanel() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<DetectionResult[]>([]);

  const runDetection = async () => {
    if (running) return;
    setRunning(true);
    setResults([]);
    try {
      const hidResult = await probeWebHidVia();
      setResults([hidResult]);
      const serialResult = await probeZmkSerial();
      setResults([hidResult, serialResult]);
    } finally {
      setRunning(false);
    }
  };

  const openQmkEditor = (result: DetectionResult) => {
    if (result.client && result.device) {
      stashPendingQmkConnection({
        client: result.client,
        device: result.device,
      });
    }
    window.location.hash = "#/qmk-probe";
  };

  const isSuccess = (kind: DetectionResult["kind"]) =>
    kind === "via" || kind === "vial" || kind === "zmk";

  return (
    <section
      aria-label="Detect keyboard"
      className="mt-4 rounded-2xl border border-base-content/10 bg-base-100 p-4 shadow-xl sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Detect my keyboard</h2>
          <p className="mt-1 text-sm leading-6 text-base-content/65">
            Plug in a board and let this page identify it — VIA, Vial, or
            ZMK Studio — then open the right editor for it.
          </p>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={() => void runDetection()}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-content transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {running ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="size-4" aria-hidden="true" />
          )}
          {running ? "Detecting…" : "Detect keyboard"}
        </button>
      </div>

      {results.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {results.map((result, index) => (
            <li
              key={`${result.kind}-${index}`}
              className="flex items-start gap-3 rounded-xl border border-base-content/10 bg-base-200/60 p-3"
            >
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg shadow-sm ${
                  isSuccess(result.kind)
                    ? "bg-primary/15 text-primary"
                    : "bg-base-100 text-base-content/50"
                }`}
              >
                {isSuccess(result.kind) ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Info className="size-4" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {result.title}
                </span>
                <span className="mt-0.5 block text-sm leading-5 text-base-content/65 [overflow-wrap:anywhere]">
                  {result.detail}
                </span>
              </span>
              {(result.kind === "via" || result.kind === "vial") && (
                <button
                  type="button"
                  onClick={() => openQmkEditor(result)}
                  className="inline-flex h-9 shrink-0 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-content transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Open editor
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-xs leading-5 text-base-content/55">
        Bluetooth keyboards are not probed automatically — use the
        Bluetooth connection above for those.
      </p>
    </section>
  );
}

function BrowserSupport() {
  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
      <div className="flex items-start gap-3">
        <ShieldCheck
          className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
          aria-hidden="true"
        />
        <div className="min-w-0 text-sm leading-6">
          <p className="font-semibold">This browser cannot reach a keyboard</p>
          <p className="mt-1 text-base-content/75">
            ZMK Studio connects with{" "}
            <ExternalLink href="https://caniuse.com/web-serial">
              Web Serial
            </ExternalLink>{" "}
            for USB, or{" "}
            <ExternalLink href="https://caniuse.com/web-bluetooth">
              Web Bluetooth
            </ExternalLink>{" "}
            for wireless on Linux.
          </p>
          <p className="mt-2 text-base-content/75">
            Try desktop Chrome or Edge over HTTPS or localhost. USB also needs
            your operating system to allow serial device access.
          </p>
        </div>
      </div>
    </div>
  );
}

export const ConnectScreen = ({
  transports,
  onTransportCreated,
  error,
  connecting,
  onClearError,
  onShowAbout,
  onShowLicenseNotice,
}: ConnectScreenProps) => {
  const [localError, setLocalError] = useState<string>();

  const status = localError ?? error;
  const haveTransports = transports.length > 0;

  return (
    <div className="bg-dot-grid flex h-full min-h-0 w-full flex-col overflow-hidden bg-base-200 text-base-content">
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
        <div className="w-full max-w-2xl">
          <div className="mb-6 flex items-center gap-3">
            <img
              src="/zmk.svg"
              alt=""
              className="size-11 rounded-xl shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                ZMK Studio
              </p>
              <h1 className="truncate text-xl font-semibold">
                Keymap Editor
              </h1>
            </div>
            <div className="ml-auto shrink-0">
              <ThemePicker />
            </div>
          </div>

          <section className="rounded-2xl border border-base-content/10 bg-base-100 p-5 shadow-xl sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Keyboard className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">Connect your keyboard</h2>
                <p className="mt-1 text-sm leading-6 text-base-content/70">
                  Edits apply to the device as you make them. Save to keep them
                  across a restart.
                </p>
              </div>
            </div>

            {status && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm leading-5 [overflow-wrap:anywhere]"
              >
                {status}
              </div>
            )}

            {(connecting || status) && (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex items-center gap-2 rounded-lg bg-base-200 px-3 py-2 text-sm text-base-content/75"
              >
                <Loader2
                  className={`size-4 shrink-0 ${connecting ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {connecting
                  ? "Connecting to your keyboard…"
                  : "Choose a connection type to try again."}
              </div>
            )}

            {haveTransports ? (
              <TransportChoices
                transports={transports}
                onTransportCreated={onTransportCreated}
                connecting={connecting}
                onClearError={onClearError}
                onLocalError={setLocalError}
                error={error}
              />
            ) : (
              <BrowserSupport />
            )}
          </section>

          <DeviceDetectionPanel />

          <p className="mt-4 text-center text-xs leading-5 text-base-content/60">
            No editing happens offline. A connected keyboard is always required.
          </p>

          <div className="mt-3 flex flex-col gap-3">
            <a
              href="#/keytest"
              className="group flex w-full items-center gap-3 rounded-xl border border-base-content/15 bg-base-200/60 p-3 text-left transition hover:border-primary hover:bg-base-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-base-100 text-primary shadow-sm">
                <Keyboard className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Keytest</span>
                <span className="mt-0.5 block text-sm leading-5 text-base-content/65">
                  Test every key on your keyboard in the browser — no device
                  connection needed.
                </span>
              </span>
              <ChevronRight
                className="size-4 shrink-0 text-base-content/40 transition group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
            <a
              href="#/qmk-probe"
              className="group flex w-full items-center gap-3 rounded-xl border border-base-content/15 bg-base-200/60 p-3 text-left transition hover:border-primary hover:bg-base-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-base-100 text-primary shadow-sm">
                <Cable className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  QMK / VIA / Vial editor
                </span>
                <span className="mt-0.5 block text-sm leading-5 text-base-content/65">
                  Edit a QMK/VIA/Vial board over WebHID — keymap, lighting,
                  encoders, tap dance, combos, and macros.
                </span>
              </span>
              <ChevronRight
                className="size-4 shrink-0 text-base-content/40 transition group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </main>
      <AppFooter
        onShowAbout={onShowAbout ?? (() => {})}
        onShowLicenseNotice={onShowLicenseNotice ?? (() => {})}
      />
    </div>
  );
};
