import { Info, MousePointerClick, X } from "lucide-react";

import type { GetBehaviorDetailsResponse } from "@zmkfirmware/zmk-studio-ts-client/behaviors";
import type { BehaviorBinding } from "@zmkfirmware/zmk-studio-ts-client/keymap";
import { BehaviorBindingPicker } from "../behaviors/BehaviorBindingPicker";
import { summarizeBinding } from "./bindingSummary";

export interface BindingInspectorProps {
  layerIndex: number;
  layerName: string;
  keyPosition?: number;
  binding?: BehaviorBinding | null;
  behaviors: Record<number, GetBehaviorDetailsResponse>;
  layers: { id: number; name: string }[];
  pickerVersion: number;
  onBindingChanged: (binding: BehaviorBinding) => void;
  onClearSelection: () => void;
}

export const BindingInspector = ({
  layerIndex,
  layerName,
  keyPosition,
  binding,
  behaviors,
  layers,
  pickerVersion,
  onBindingChanged,
  onClearSelection,
}: BindingInspectorProps) => {
  if (keyPosition === undefined) {
    return (
      <div
        id="binding-editor"
        role="region"
        aria-label="Binding editor"
        className="flex h-full min-h-0 flex-col items-center justify-center gap-3 overflow-y-auto p-6 text-center"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-base-100 text-base-content/50 shadow-sm">
          <MousePointerClick className="size-6" aria-hidden="true" />
        </span>
        <p className="font-semibold">No key selected</p>
        <p className="max-w-xs text-sm leading-6 text-base-content/65">
          Select a key on the keyboard to see its current binding and choose a
          new one.
        </p>
        <p className="mt-2 flex max-w-xs items-start gap-2 rounded-lg bg-base-100 px-3 py-2 text-left text-xs leading-5 text-base-content/60">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Edits apply to the device immediately. Use Save in the header to keep
          them.
        </p>
      </div>
    );
  }

  const summary = binding
    ? summarizeBinding(binding, behaviors, layers)
    : undefined;

  return (
    <div
      id="binding-editor"
      role="region"
      aria-label="Binding editor"
      className="flex h-full min-h-0 flex-col"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-base-content/10 px-4 py-2.5">
        <div className="min-w-0 shrink-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
            Selected key
          </p>
          <h2 className="mt-0.5 text-lg font-semibold leading-tight">
            Key {keyPosition + 1}
          </h2>
          <p className="truncate text-sm text-base-content/65" title={layerName}>
            Layer {layerIndex} · {layerName}
          </p>
        </div>
        <section
          aria-label="Current binding"
          className="flex min-w-48 flex-1 items-center gap-3 rounded-xl border border-base-content/10 bg-base-100 px-3 py-2"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
              Current binding
            </p>
            <p className="truncate font-semibold leading-tight" title={summary?.title}>
              {summary?.title ?? "Loading binding…"}
              {summary?.detail && (
                <span className="font-normal text-base-content/65">
                  {" "}
                  · {summary.detail}
                </span>
              )}
            </p>
          </div>
        </section>
        <p
          className="flex shrink-0 items-center gap-1.5 text-xs leading-5 text-base-content/55"
          title="Changes apply temporarily on the device. Save keeps them. Discard restores the last saved keymap."
        >
          <Info className="size-4 shrink-0" aria-hidden="true" />
          <span className="hidden max-w-56 xl:block">
            Changes apply live. Save keeps them; Discard restores the last
            saved keymap.
          </span>
        </p>
        <button
          type="button"
          aria-label="Clear key selection"
          title="Clear key selection"
          className="shrink-0 rounded-lg p-1.5 text-base-content/50 hover:bg-base-100 hover:text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          onClick={onClearSelection}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 [overflow-wrap:anywhere] lg:overflow-hidden">
        <section
          aria-label="Change binding"
          className="flex h-full min-h-0 min-w-0 flex-col"
        >
          <div className="mb-3 flex shrink-0 items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold">Change binding</h3>
            <span className="text-xs text-base-content/55">Live on device</span>
          </div>
          {binding ? (
            <BehaviorBindingPicker
              key={`${layerIndex}-${keyPosition}-${pickerVersion}`}
              binding={binding}
              behaviors={Object.values(behaviors)}
              layers={layers}
              onBindingChanged={onBindingChanged}
            />
          ) : (
            <p className="rounded-lg border border-base-content/10 bg-base-100 p-3 text-sm text-base-content/65">
              Loading this key's binding…
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
