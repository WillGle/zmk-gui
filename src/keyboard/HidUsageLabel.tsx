import { hid_usage_get_binding_labels } from "../hid-usages";

export interface HidUsageLabelProps {
  hid_usage: number;
  fontSize?: number;
}

export const HidUsageLabel = ({ hid_usage, fontSize = 10 }: HidUsageLabelProps) => {
  const labels = hid_usage_get_binding_labels(hid_usage);

  return (
    <span
      className="break-normal"
      style={{ fontSize: `${fontSize}px`, lineHeight: 1.15 }}
      aria-label={labels.long}
      title={labels.long}
    >
      {labels.short}
    </span>
  );
};
