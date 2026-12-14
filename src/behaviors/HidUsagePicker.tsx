import { Checkbox, CheckboxGroup, Label } from "react-aria-components";
import {
  hid_usage_from_page_and_id,
  hid_usage_get_binding_labels,
  hid_usage_page_get_ids,
} from "../hid-usages";
import { useCallback, useId, useMemo, useState } from "react";
import { X } from "lucide-react";

export interface HidUsagePage {
  id: number;
  min?: number;
  max?: number;
}

export interface HidUsagePickerProps {
  label?: string;
  value?: number;
  usagePages: HidUsagePage[];
  onValueChanged: (value?: number) => void;
}

const usagesForPage = (page: HidUsagePage, query: string) => {
  const info = hid_usage_page_get_ids(page.id);
  let usages = info?.UsageIds || [];
  if (page.max || page.min) {
    usages = usages.filter(
      (i) =>
        (i.Id <= (page.max || Number.MAX_SAFE_INTEGER) &&
          i.Id >= (page.min || 0)) ||
        (page.id === 7 && i.Id >= 0xe0 && i.Id <= 0xe7)
    );
  }
  const normalizedQuery = query.trim().toLowerCase();
  return {
    info,
    usages: normalizedQuery
      ? usages.filter((usage) =>
          usage.Name.toLowerCase().includes(normalizedQuery)
        )
      : usages,
  };
};

const pageTabLabel = (page: HidUsagePage) => {
  if (page.id === 7) return "Keyboard";
  if (page.id === 12) return "Media";
  return hid_usage_page_get_ids(page.id)?.Name ?? `Page ${page.id}`;
};

enum Mods {
  LeftControl = 0x01,
  LeftShift = 0x02,
  LeftAlt = 0x04,
  LeftGUI = 0x08,
  RightControl = 0x10,
  RightShift = 0x20,
  RightAlt = 0x40,
  RightGUI = 0x80,
}

const mod_labels: Record<Mods, string> = {
  [Mods.LeftControl]: "L Ctrl",
  [Mods.LeftShift]: "L Shift",
  [Mods.LeftAlt]: "L Alt",
  [Mods.LeftGUI]: "L GUI",
  [Mods.RightControl]: "R Ctrl",
  [Mods.RightShift]: "R Shift",
  [Mods.RightAlt]: "R Alt",
  [Mods.RightGUI]: "R GUI",
};

const all_mods = [
  Mods.LeftControl,
  Mods.LeftShift,
  Mods.LeftAlt,
  Mods.LeftGUI,
  Mods.RightControl,
  Mods.RightShift,
  Mods.RightAlt,
  Mods.RightGUI,
];

function mods_to_flags(mods: Mods[]): number {
  return mods.reduce((a, v) => a + v, 0);
}

function mask_mods(value: number) {
  return value & ~(mods_to_flags(all_mods) << 24);
}

export const HidUsagePicker = ({
  label,
  value,
  usagePages,
  onValueChanged,
}: HidUsagePickerProps) => {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [activePageId, setActivePageId] = useState(usagePages[0]?.id ?? 7);
  const fieldLabel = label || "Key or media";
  const mods = useMemo(() => {
    const flags = value ? value >> 24 : 0;

    return all_mods.filter((m) => m & flags).map((m) => m.toLocaleString());
  }, [value]);

  const selectionChanged = useCallback(
    (usage: number) => {
      const mod_flags = mods_to_flags(mods.map((m) => parseInt(m)));
      onValueChanged(usage | (mod_flags << 24));
    },
    [onValueChanged, mods]
  );

  const modifiersChanged = useCallback(
    (m: string[]) => {
      if (!value) {
        return;
      }

      const mod_flags = mods_to_flags(m.map((m) => parseInt(m)));
      const new_value = mask_mods(value) | (mod_flags << 24);
      onValueChanged(new_value);
    },
    [value, onValueChanged]
  );

  const activePage =
    usagePages.find((page) => page.id === activePageId) ?? usagePages[0];
  const activeUsages = useMemo(
    () => (activePage ? usagesForPage(activePage, query).usages : []),
    [activePage, query]
  );
  const pageCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const page of usagePages) {
      counts.set(page.id, usagesForPage(page, query).usages.length);
    }
    return counts;
  }, [usagePages, query]);

  const selectedUsage = value ? mask_mods(value) : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:gap-3">
      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-1">
        <label htmlFor={searchId} className="text-sm font-medium">
          {fieldLabel}
        </label>
        <div className="relative">
          <input
            id={searchId}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search keys or media…"
            className="h-10 w-full min-w-0 rounded-lg border border-base-content/15 bg-base-200 px-3 pr-9 text-sm placeholder:text-base-content/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-base-content/50 transition hover:text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {usagePages.length > 1 && (
          <div
            role="tablist"
            aria-label="Key categories"
            className="mt-1 flex gap-1"
          >
            {usagePages.map((page) => {
              const active = page.id === activePage?.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePageId(page.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                    active
                      ? "bg-primary text-primary-content"
                      : "bg-base-content/10 text-base-content/60 hover:text-base-content"
                  }`}
                >
                  {pageTabLabel(page)} ({pageCounts.get(page.id) ?? 0})
                </button>
              );
            })}
          </div>
        )}

        <div className="grid max-h-72 grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5 overflow-y-auto rounded-xl border border-base-content/10 bg-base-200/60 p-2 lg:max-h-[36rem] lg:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]">
          {activeUsages.length === 0 ? (
            <p className="col-span-full py-6 text-center text-sm text-base-content/55">
              No keys match “{query.trim()}”.
            </p>
          ) : (
            activeUsages.map((usage) => {
              const usageValue = hid_usage_from_page_and_id(
                activePage.id,
                usage.Id
              );
              const selected = selectedUsage === usageValue;
              const shortLabel =
                hid_usage_get_binding_labels(usageValue).short || usage.Name;
              return (
                <button
                  key={usage.Id}
                  type="button"
                  aria-pressed={selected}
                  title={usage.Name}
                  onClick={() => selectionChanged(usageValue)}
                  className={`flex min-h-11 min-w-0 items-center justify-center rounded-lg border px-1 py-1.5 text-center text-[11px] font-medium leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent lg:min-h-14 lg:text-sm ${
                    selected
                      ? "border-primary bg-primary text-primary-content"
                      : "border-base-content/10 bg-base-100 text-base-content/75 hover:border-primary hover:text-primary"
                  }`}
                >
                  <span className="min-w-0 break-words">{shortLabel}</span>
                </button>
              );
            })
          )}
        </div>
        <p className="text-xs leading-5 text-base-content/55">
          Search or tap a tile to choose a key.
        </p>
      </div>

      <CheckboxGroup
        aria-label="Implicit Modifiers"
        className="flex min-w-0 flex-col gap-1.5 lg:sticky lg:top-0 lg:w-48 lg:shrink-0 lg:self-start"
        value={mods}
        onChange={modifiersChanged}
      >
        <Label className="text-sm font-medium">
          Modifiers{" "}
          <span className="font-normal text-base-content/55">(optional)</span>
        </Label>
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
          {all_mods.map((m) => (
            <Checkbox
              key={m}
              value={m.toLocaleString()}
              className="flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-base-content/15 bg-base-200 px-2 text-xs hover:border-primary rac-selected:border-primary rac-selected:bg-primary rac-selected:text-primary-content rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-accent lg:min-h-11 lg:text-sm"
            >
              {({ isSelected }) => (
                <>
                  <span aria-hidden="true" className="w-3 text-center">
                    {isSelected ? "✓" : "+"}
                  </span>
                  {mod_labels[m]}
                </>
              )}
            </Checkbox>
          ))}
        </div>
        <p className="text-xs leading-5 text-base-content/55">
          Highlighted modifiers are included in the binding.
        </p>
      </CheckboxGroup>
    </div>
  );
};
