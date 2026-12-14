import { useEffect, useId, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";

import {
  GetBehaviorDetailsResponse,
  BehaviorBindingParametersSet,
} from "@zmkfirmware/zmk-studio-ts-client/behaviors";
import { BehaviorBinding } from "@zmkfirmware/zmk-studio-ts-client/keymap";
import { BehaviorParametersPicker } from "./BehaviorParametersPicker";
import { validateValue } from "./parameters";
import { BINDING_GROUPS, bindingGroup } from "../keyboard/bindingSummary";

export interface BehaviorBindingPickerProps {
  binding: BehaviorBinding;
  behaviors: GetBehaviorDetailsResponse[];
  layers: { id: number; name: string }[];
  onBindingChanged: (binding: BehaviorBinding) => void;
}

function validateBinding(
  metadata: BehaviorBindingParametersSet[],
  layerIds: number[],
  param1?: number,
  param2?: number
): boolean {
  if (
    (param1 === undefined || param1 === 0) &&
    metadata.every((s) => !s.param1 || s.param1.length === 0)
  ) {
    return true;
  }

  const matchingSet = metadata.find((s) =>
    validateValue(layerIds, param1, s.param1)
  );

  if (!matchingSet) {
    return false;
  }

  return validateValue(layerIds, param2, matchingSet.param2);
}

export const BehaviorBindingPicker = ({
  binding,
  layers,
  behaviors,
  onBindingChanged,
}: BehaviorBindingPickerProps) => {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [behaviorId, setBehaviorId] = useState(binding.behaviorId);
  const [param1, setParam1] = useState<number | undefined>(binding.param1);
  const [param2, setParam2] = useState<number | undefined>(binding.param2);

  const metadata = useMemo(
    () => behaviors.find((b) => b.id == behaviorId)?.metadata,
    [behaviorId, behaviors]
  );

  const sortedBehaviors = useMemo(
    () =>
      [...behaviors].sort((a, b) => a.displayName.localeCompare(b.displayName)),
    [behaviors]
  );

  const groupedBehaviors = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = sortedBehaviors.filter((b) =>
      b.displayName.toLowerCase().includes(normalized)
    );
    return BINDING_GROUPS.map((group) => ({
      ...group,
      behaviors: filtered.filter((b) => bindingGroup(b) === group.id),
    }));
  }, [query, sortedBehaviors]);

  const filteredCount = groupedBehaviors.reduce(
    (count, group) => count + group.behaviors.length,
    0
  );

  const applyBinding = (
    nextBehaviorId: number,
    nextParam1?: number,
    nextParam2?: number
  ) => {
    const nextMetadata = behaviors.find(
      (behavior) => behavior.id === nextBehaviorId
    )?.metadata;
    if (
      nextMetadata &&
      validateBinding(
        nextMetadata,
        layers.map(({ id }) => id),
        nextParam1,
        nextParam2
      )
    ) {
      onBindingChanged({
        behaviorId: nextBehaviorId,
        param1: nextParam1 || 0,
        param2: nextParam2 || 0,
      });
    }
  };

  const selectBehavior = (nextBehaviorId: number) => {
    if (nextBehaviorId === behaviorId) return;
    setBehaviorId(nextBehaviorId);
    setParam1(0);
    setParam2(0);
    applyBinding(nextBehaviorId, 0, 0);
  };

  useEffect(() => {
    setBehaviorId(binding.behaviorId);
    setParam1(binding.param1);
    setParam2(binding.param2);
  }, [binding]);

  const hasParameters = !!metadata?.some(
    (set) => set.param1.length > 0 || set.param2.length > 0
  );

  return (
    <div
      className={`flex min-w-0 flex-col gap-3 lg:grid lg:min-h-0 lg:flex-1 lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-4 ${
        hasParameters
          ? "lg:grid-cols-[minmax(0,36rem)_minmax(0,38rem)] lg:justify-center"
          : "lg:grid-cols-[minmax(0,36rem)] lg:justify-center"
      }`}
    >
      <div className="flex flex-col gap-1.5 lg:col-start-1 lg:row-start-1 lg:min-w-0">
        <label htmlFor={searchId} className="text-sm font-medium">
          Binding type
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-base-content/45"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            placeholder="Search binding types…"
            className="h-10 w-full rounded-lg border border-base-content/15 bg-base-100 pl-9 pr-3 text-sm placeholder:text-base-content/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <p role="status" aria-live="polite" className="text-xs text-base-content/55">
          {query.trim()
            ? `${filteredCount} matching binding type${
                filteredCount === 1 ? "" : "s"
              }`
            : `${sortedBehaviors.length} binding type${
                sortedBehaviors.length === 1 ? "" : "s"
              } available`}
        </p>
      </div>

      <div
        role="group"
        aria-label="Binding types"
        className="max-h-64 min-h-12 overflow-y-auto rounded-xl border border-base-content/10 bg-base-100 p-1.5 lg:col-start-1 lg:row-start-2 lg:min-h-0 lg:max-h-none"
      >
        {filteredCount === 0 ? (
          <p className="px-2 py-4 text-center text-sm text-base-content/55">
            No binding types match “{query.trim()}”.
          </p>
        ) : (
          groupedBehaviors.map((group) => {
            if (group.behaviors.length === 0) return null;
            return (
              <div key={group.id} className="flex flex-col gap-1.5">
                <p className="px-1 pb-0.5 pt-2 text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                  {group.behaviors.map((behavior) => {
                    const current = behavior.id === behaviorId;
                    return (
                      <button
                        key={behavior.id}
                        type="button"
                        aria-pressed={current}
                        title={behavior.displayName}
                        className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-center text-[13px] leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                          current
                            ? "border-primary bg-primary/15 font-semibold text-primary"
                            : "border-base-content/10 bg-base-200/60 hover:border-primary hover:text-primary"
                        }`}
                        onClick={() => selectBehavior(behavior.id)}
                      >
                        <span className="min-w-0 break-words">
                          {behavior.displayName}
                        </span>
                        {current && (
                          <Check
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {metadata && hasParameters && (
        <section
          aria-label="Binding parameters"
          className="min-w-0 rounded-xl border border-base-content/10 bg-base-100 p-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-0 lg:overflow-y-auto"
        >
          <h4 className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
            Parameters
          </h4>
          <div className="mt-3">
            <BehaviorParametersPicker
              metadata={metadata}
              param1={param1}
              param2={param2}
              layers={layers}
              onParam1Changed={(value) => {
                setParam1(value);
                applyBinding(behaviorId, value, param2);
              }}
              onParam2Changed={(value) => {
                setParam2(value);
                applyBinding(behaviorId, param1, value);
              }}
            />
          </div>
        </section>
      )}
    </div>
  );
};
