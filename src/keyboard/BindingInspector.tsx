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
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-base-content/10 px-4 py-2.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
            Selected key
          </p>
          <h2 className="mt-1 text-lg font-semibold">
            Key {keyPosition + 1}
          </h2>
          <p className="truncate text-sm text-base-content/65" title={layerName}>
            Layer {layerIndex} · {layerName}
          </p>
        </div>
        <button
          type="button"
          aria-label="Clear key selection"
          title="Clear key selection"
          className="rounded-lg p-1.5 text-base-content/50 hover:bg-base-100 hover:text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          onClick={onClearSelection}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 [overflow-wrap:anywhere] lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <div className="flex min-h-0 flex-col gap-4 lg:overflow-y-auto lg:pb-1 lg:pr-1">
          <section
            aria-label="Current binding"
            className="rounded-xl border border-base-content/10 bg-base-100 p-3"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-base-content/50">
              Current binding
            </p>
            <p className="mt-1 font-semibold">
              {summary?.title ?? "Loading binding…"}
            </p>
            {summary?.detail && (
              <p className="mt-0.5 text-sm text-base-content/65">
                {summary.detail}
              </p>
            )}
          </section>

          <p className="flex items-start gap-2 border-t border-base-content/10 pt-4 text-xs leading-5 text-base-content/55">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Changes apply temporarily on the device. Save keeps them. Discard
            restores the last saved keymap.
          </p>
        </div>

        <section
          aria-label="Change binding"
          className="flex min-h-0 min-w-0 flex-col"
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
