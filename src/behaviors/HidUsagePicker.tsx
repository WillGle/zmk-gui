import {
  Button,
  Checkbox,
  CheckboxGroup,
  Collection,
  ComboBox,
  Header,
  Input,
  Key,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Section,
} from "react-aria-components";
import {
  hid_usage_from_page_and_id,
  hid_usage_page_get_ids,
} from "../hid-usages";
import { useCallback, useId, useMemo, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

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

type UsageSectionProps = HidUsagePage & { query: string };

const UsageSection = ({ id, min, max, query }: UsageSectionProps) => {
  const info = useMemo(() => hid_usage_page_get_ids(id), [id]);

  const usages = useMemo(() => {
    let usages = info?.UsageIds || [];
    if (max || min) {
      usages = usages.filter(
        (i) =>
          (i.Id <= (max || Number.MAX_SAFE_INTEGER) && i.Id >= (min || 0)) ||
          (id === 7 && i.Id >= 0xe0 && i.Id <= 0xe7)
      );
    }

    return usages.filter((usage) =>
      usage.Name.toLowerCase().includes(query.trim().toLowerCase())
    );
  }, [id, min, max, info, query]);

  if (usages.length === 0) {
    return null;
  }

  return (
    <Section id={id}>
      <Header className="sticky top-0 z-10 bg-base-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
        {info?.Name}
      </Header>
      <Collection items={usages}>
        {(i) => (
          <ListBoxItem
            textValue={i.Name}
            className="relative flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none rac-hover:bg-base-200 rac-focus:bg-base-200 rac-selected:bg-primary/15 rac-selected:font-medium rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-accent"
            id={hid_usage_from_page_and_id(id, i.Id)}
          >
            {({ isSelected }) => (
              <>
                <Check
                  className={`size-3.5 shrink-0 text-primary ${
                    isSelected ? "opacity-100" : "opacity-0"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{i.Name}</span>
              </>
            )}
          </ListBoxItem>
        )}
      </Collection>
    </Section>
  );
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
  const labelId = useId();
  const [query, setQuery] = useState("");
  const fieldLabel = label || "Key or media";
  const mods = useMemo(() => {
    const flags = value ? value >> 24 : 0;

    return all_mods.filter((m) => m & flags).map((m) => m.toLocaleString());
  }, [value]);

  const selectionChanged = useCallback(
    (e: Key | null) => {
      let value = typeof e == "number" ? e : undefined;
      if (value !== undefined) {
        const mod_flags = mods_to_flags(mods.map((m) => parseInt(m)));
        value = value | (mod_flags << 24);
      }

      onValueChanged(value);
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

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label id={labelId} className="text-sm font-medium">
          {fieldLabel}
        </Label>
        <ComboBox
          selectedKey={value ? mask_mods(value) : null}
          onSelectionChange={selectionChanged}
          aria-labelledby={labelId}
          onInputChange={setQuery}
          onOpenChange={(open) => {
            if (!open) setQuery("");
          }}
        >
          <div className="flex min-w-0">
            <Input
              placeholder="Search keys or media…"
              className="h-10 min-w-0 w-full rounded-l-lg border border-base-content/15 bg-base-200 px-3 text-sm placeholder:text-base-content/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
            <Button
              aria-label="Show keys and media"
              className="flex size-10 shrink-0 items-center justify-center rounded-r-lg border border-l-0 border-base-content/15 bg-primary text-primary-content rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-accent"
            >
              <ChevronDown className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <Popover className="max-h-72 w-[var(--trigger-width)] max-w-[calc(100vw-2rem)] overflow-auto rounded-xl border border-base-content/10 bg-base-100 text-base-content shadow-xl">
            <ListBox
              items={usagePages}
              className="block max-h-64 min-h-[unset] overflow-auto p-1"
              selectionMode="single"
            >
              {({ id, min, max }) => (
                <UsageSection id={id} min={min} max={max} query={query} />
              )}
            </ListBox>
          </Popover>
        </ComboBox>
        <p className="text-xs leading-5 text-base-content/55">
          Type a key or media name to search.
        </p>
      </div>

      <CheckboxGroup
        aria-label="Implicit Modifiers"
        className="flex min-w-0 flex-col gap-1.5"
        value={mods}
        onChange={modifiersChanged}
      >
        <Label className="text-sm font-medium">
          Modifiers{" "}
          <span className="font-normal text-base-content/55">(optional)</span>
        </Label>
        <div className="grid grid-cols-2 gap-1.5">
          {all_mods.map((m) => (
            <Checkbox
              key={m}
              value={m.toLocaleString()}
              className="flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-base-content/15 bg-base-200 px-2 text-xs hover:border-primary rac-selected:border-primary rac-selected:bg-primary rac-selected:text-primary-content rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-offset-2 rac-focus-visible:outline-accent"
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
