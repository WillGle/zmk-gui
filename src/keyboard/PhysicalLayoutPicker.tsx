import {
  Button,
  Key,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select,
  SelectValue,
  Text,
} from "react-aria-components";
import { ChevronDown } from "lucide-react";
import { PhysicalLayout, type KeyPosition } from "./PhysicalLayout";
import { useCallback } from "react";

export interface PhysicalLayoutItem {
  name: string;
  keys: Array<Omit<KeyPosition, "id">>;
}

export type PhysicalLayoutClickCallback = (index: number) => void;

export interface PhysicalLayoutPickerProps {
  layouts: Array<PhysicalLayoutItem>;

  selectedPhysicalLayoutIndex: number;

  onPhysicalLayoutClicked?: PhysicalLayoutClickCallback;
}

export const PhysicalLayoutPicker = ({
  layouts,
  selectedPhysicalLayoutIndex,
  onPhysicalLayoutClicked,
}: PhysicalLayoutPickerProps) => {
  const selectionChanged = useCallback(
    (e: Key) => {
      const index = layouts.findIndex((l) => l.name === e);
      if (index >= 0) onPhysicalLayoutClicked?.(index);
    },
    [layouts, onPhysicalLayoutClicked]
  );

  return (
    <Select
      onSelectionChange={selectionChanged}
      className="flex w-full flex-col gap-1.5"
      selectedKey={layouts[selectedPhysicalLayoutIndex]?.name}
    >
      <Label className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
        Layout
      </Label>
      <Button className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-base-content/15 bg-base-100 px-3 text-left text-sm hover:border-primary rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-accent">
        <SelectValue<PhysicalLayoutItem>>
          {(v) => (
            <span className="truncate">
              {v.selectedItem?.name ?? "Choose layout"}
            </span>
          )}
        </SelectValue>
        <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden="true" />
      </Button>
      <Popover className="max-h-80 w-[var(--trigger-width)] max-w-[calc(100vw-2rem)] overflow-auto rounded-xl border border-base-content/10 bg-base-100 p-1 text-base-content shadow-xl">
        <ListBox items={layouts} className="flex flex-col gap-1">
          {(l) => (
            <ListBoxItem
              id={l.name}
              textValue={l.name}
              className="flex cursor-pointer flex-col gap-2 rounded-lg p-2 outline-none rac-hover:bg-base-200 rac-selected:bg-primary/10 rac-selected:ring-1 rac-selected:ring-primary rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-accent"
            >
              <Text slot="label" className="text-sm font-medium">
                {l.name}
              </Text>
              <div className="pointer-events-none flex justify-center rounded-md bg-base-200/70 p-2">
                <PhysicalLayout
                  oneU={12}
                  hoverZoom={false}
                  positions={l.keys.map(
                    ({ x, y, width, height, r, rx, ry }, i) => ({
                      id: `${l.name}-${i}`,
                      x: x / 100.0,
                      y: y / 100.0,
                      width: width / 100.0,
                      height: height / 100.0,
                      r: (r || 0) / 100.0,
                      rx: (rx || 0) / 100.0,
                      ry: (ry || 0) / 100.0,
                    })
                  )}
                />
              </div>
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  );
};
