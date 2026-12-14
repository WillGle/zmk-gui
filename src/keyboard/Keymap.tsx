import type { LayoutZoom } from "./layoutZoom";
import {
  PhysicalLayout,
  Keymap as KeymapMsg,
} from "@zmkfirmware/zmk-studio-ts-client/keymap";
import type { GetBehaviorDetailsResponse } from "@zmkfirmware/zmk-studio-ts-client/behaviors";

import { PhysicalLayout as PhysicalLayoutComp } from "./PhysicalLayout";
import { HidUsageLabel } from "./HidUsageLabel";
import { summarizeBinding } from "./bindingSummary";

type BehaviorMap = Record<number, GetBehaviorDetailsResponse>;

export interface KeymapProps {
  layout: PhysicalLayout;
  keymap: KeymapMsg;
  behaviors: BehaviorMap;
  scale: LayoutZoom;
  selectedLayerIndex: number;
  selectedKeyPosition: number | undefined;
  onKeyPositionClicked: (keyPosition: number) => void;
}

export const Keymap = ({
  layout,
  keymap,
  behaviors,
  scale,
  selectedLayerIndex,
  selectedKeyPosition,
  onKeyPositionClicked,
}: KeymapProps) => {
  if (!keymap.layers[selectedLayerIndex]) {
    return <></>;
  }

  const activeLayer = keymap.layers[selectedLayerIndex];
  const layers = keymap.layers.map((layer, index) => ({
    id: layer.id,
    name: layer.name || index.toLocaleString(),
  }));

  const positions = layout.keys.map((k, i) => {
    if (i >= activeLayer.bindings.length) {
      return {
        id: `${activeLayer.id}-${i}`,
        header: "Unknown",
        x: k.x / 100.0,
        y: k.y / 100.0,
        width: k.width / 100,
        height: k.height / 100.0,
        children: <span></span>,
      };
    }

    const binding = activeLayer.bindings[i];
    const summary = summarizeBinding(binding, behaviors, layers);
    const detail =
      summary.group === "keys" ? (
        <HidUsageLabel hid_usage={binding.param1} />
      ) : summary.detail ? (
        <span className="line-clamp-2 break-all text-[10px] leading-[12px]">
          {summary.detail}
        </span>
      ) : undefined;

    return {
      id: `${activeLayer.id}-${i}`,
      label: `Key ${i + 1}: ${summary.title}${
        summary.detail ? `, ${summary.detail}` : ""
      }`,
      header: summary.title,
      x: k.x / 100.0,
      y: k.y / 100.0,
      width: k.width / 100,
      height: k.height / 100.0,
      r: (k.r || 0) / 100.0,
      rx: (k.rx || 0) / 100.0,
      ry: (k.ry || 0) / 100.0,
      children: detail,
    };
  });

  return (
    <PhysicalLayoutComp
      positions={positions}
      oneU={48}
      hoverZoom={true}
      zoom={scale}
      selectedPosition={selectedKeyPosition}
      onPositionClicked={onKeyPositionClicked}
    />
  );
};
