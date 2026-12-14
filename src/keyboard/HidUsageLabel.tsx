import { hid_usage_get_binding_labels } from "../hid-usages";

export interface HidUsageLabelProps {
  hid_usage: number;
}

export const HidUsageLabel = ({ hid_usage }: HidUsageLabelProps) => {
  const labels = hid_usage_get_binding_labels(hid_usage);

  return (
    <span
      className="line-clamp-2 break-all text-[10px] leading-[12px]"
      aria-label={labels.long}
      title={labels.long}
    >
      {labels.short}
    </span>
  );
};
