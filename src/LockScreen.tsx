import { CheckCircle2, Loader2, LockKeyhole } from "lucide-react";

import { AppFooter } from "./AppFooter";
import { ExternalLink } from "./misc/ExternalLink";

export interface LockScreenProps {
  deviceName?: string;
  checking?: boolean;
  onDisconnect?: () => void;
  onShowAbout?: () => void;
  onShowLicenseNotice?: () => void;
}

export const LockScreen = ({
  deviceName,
  checking = false,
  onDisconnect,
  onShowAbout,
  onShowLicenseNotice,
}: LockScreenProps) => {
  return (
    <div className="bg-dot-grid flex h-full min-h-0 w-full flex-col overflow-hidden bg-base-200 text-base-content">
      <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
        <section className="w-full max-w-xl rounded-2xl border border-base-content/10 bg-base-100 p-6 shadow-xl sm:p-8">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {checking ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <LockKeyhole className="size-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-base-content/50">
                {checking ? "Checking device" : "Device locked"}
              </p>
              <h1 className="mt-1 text-2xl font-semibold">
                {checking ? "Getting your keyboard ready…" : "Unlock to continue"}
              </h1>
              <p className="mt-2 text-sm leading-6 text-base-content/70">
                {deviceName ? (
                  <>
                    Connected to{" "}
                    <span className="font-semibold text-base-content">
                      {deviceName}
                    </span>
                    .
                  </>
                ) : (
                  "Your keyboard is connected."
                )}
              </p>
            </div>
          </div>

          {!checking && (
            <div className="mt-6 flex flex-col gap-3 text-sm leading-6 text-base-content/75">
              <p>
                For security, this keyboard requires an unlock action before ZMK
                Studio can edit it. Use your keyboard's Studio Unlock combo. The
                editor opens here automatically once the keyboard reports that it
                is unlocked.
              </p>
              <p>
                If Studio unlock has not been added to your keymap, read the{" "}
                <ExternalLink href="https://zmk.dev/docs/keymaps/behaviors/studio-unlock">
                  Studio Unlock Behavior
                </ExternalLink>{" "}
                documentation.
              </p>
              <div
                role="status"
                aria-live="polite"
                className="mt-2 flex items-center gap-2 rounded-lg bg-base-200 px-3 py-2.5 text-sm"
              >
                <Loader2
                  className="size-4 shrink-0 animate-spin text-primary"
                  aria-hidden="true"
                />
                Waiting for the keyboard to unlock…
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-base-content/10 pt-5">
            <p className="flex min-w-0 flex-1 items-center gap-2 text-xs text-base-content/60">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              The editor opens as soon as the device unlocks.
            </p>
            {onDisconnect && (
              <button
                type="button"
                className="rounded-lg bg-base-200 px-3 py-2 text-sm hover:bg-base-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                onClick={onDisconnect}
              >
                Disconnect
              </button>
            )}
          </div>
        </section>
      </main>
      <AppFooter
        onShowAbout={onShowAbout ?? (() => {})}
        onShowLicenseNotice={onShowLicenseNotice ?? (() => {})}
      />
    </div>
  );
};
