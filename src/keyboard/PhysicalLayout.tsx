import {
  CSSProperties,
  PropsWithChildren,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Key } from "./Key";
import type { LayoutZoom } from "./layoutZoom";

export type KeyPosition = PropsWithChildren<{
  id: string;
  header?: string;
  label?: string;
  width: number;
  height: number;
  x: number;
  y: number;
  r?: number;
  rx?: number;
  ry?: number;
}>;

interface PhysicalLayoutProps {
  positions: Array<KeyPosition>;
  selectedPosition?: number;
  oneU?: number;
  hoverZoom?: boolean;
  zoom?: LayoutZoom;
  onPositionClicked?: (position: number) => void;
}

interface PhysicalLayoutPositionLocation {
  x: number;
  y: number;
  r?: number;
  rx?: number;
  ry?: number;
}

function scalePosition(
  { x, y, r, rx, ry }: PhysicalLayoutPositionLocation,
  oneU: number,
): CSSProperties {
  const left = x * oneU;
  const top = y * oneU;
  let transformOrigin = undefined;
  let transform = undefined;
  const transformStyle = "preserve-3d";

  if (r) {
    // Use `??` so an explicit rotation origin of 0 is honored; `rx || x`
    // collapsed a legitimate 0 back to the key's own position, pivoting the
    // key around its own corner instead of the layout origin (#97).
    const transformX = ((rx ?? x) - x) * oneU;
    const transformY = ((ry ?? y) - y) * oneU;
    transformOrigin = `${transformX}px ${transformY}px`;
    transform = `rotate(${r}deg)`;
  }

  return {
    top,
    left,
    transformOrigin,
    transform,
    transformStyle,
  };
}

export const PhysicalLayout = ({
  positions,
  selectedPosition,
  oneU = 48,
  onPositionClicked,
  ...props
}: PhysicalLayoutProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Include rotated corners so every key, including negative coordinates, fits.
  const corners = positions.flatMap((p) => {
    const angle = ((p.r ?? 0) * Math.PI) / 180;
    const rx = p.rx ?? p.x;
    const ry = p.ry ?? p.y;
    return [[p.x, p.y], [p.x + p.width, p.y],
      [p.x, p.y + p.height], [p.x + p.width, p.y + p.height]]
      .map(([x, y]) => ({
        x: rx + (x - rx) * Math.cos(angle) - (y - ry) * Math.sin(angle),
        y: ry + (x - rx) * Math.sin(angle) + (y - ry) * Math.cos(angle),
      }));
  });
  const left = Math.min(0, ...corners.map((p) => p.x));
  const top = Math.min(0, ...corners.map((p) => p.y));
  const width = (Math.max(0, ...corners.map((p) => p.x)) - left) * oneU;
  const height = (Math.max(0, ...corners.map((p) => p.y)) - top) * oneU;
  const gutter = 8; // Scale the focus/selection gutter along with the keys.

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const parent = element.parentElement;
    if (!parent) return;

    const calculateScale = () => {
      if (props.zoom === "auto") {
        const padding = getComputedStyle(parent);
        const availableWidth = parent.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight);
        const availableHeight = parent.clientHeight - parseFloat(padding.paddingTop) - parseFloat(padding.paddingBottom);
        const newScale = Math.min(
          availableWidth / (width + 2 * gutter),
          availableHeight / (height + 2 * gutter),
        );
        setScale(Math.max(0, newScale));
      } else {
        setScale(props.zoom || 1);
      }
    };

    calculateScale(); // Initial calculation

    const resizeObserver = new ResizeObserver(() => {
      calculateScale();
    });

    resizeObserver.observe(parent);

    return () => {
      resizeObserver.disconnect();
    };
  }, [props.zoom, width, height]);

  const positionItems = positions.map((p, idx) => (
    <div key={p.id} className="absolute focus-within:z-10" style={{
      ...scalePosition(p, oneU),
      left: (p.x - left) * oneU,
      top: (p.y - top) * oneU,
    }}>
      <Key
        {...p}
        label={p.label || `Key ${idx + 1}: ${p.header || "Unknown"}`}
        oneU={oneU}
        selected={idx === selectedPosition}
        onClick={() => onPositionClicked?.(idx)}
      />
    </div>
  ));

  return (
    <div
      className="relative shrink-0 overflow-clip"
      style={{
        height: (height + 2 * gutter) * scale,
        width: (width + 2 * gutter) * scale,
        margin: props.zoom === "auto" ? "auto" : undefined,
      }}
      ref={ref}
    >
      <div className="absolute" style={{
        left: gutter * scale,
        top: gutter * scale,
        width,
        height,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        transformStyle: "preserve-3d",
      }}>
        {positionItems}
      </div>
    </div>
  );
};
