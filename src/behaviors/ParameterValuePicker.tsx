import { useId } from "react";
import { BehaviorParameterValueDescription } from "@zmkfirmware/zmk-studio-ts-client/behaviors";
import { HidUsagePicker } from "./HidUsagePicker";

export interface ParameterValuePickerProps {
  label?: string;
  value?: number;
  values: BehaviorParameterValueDescription[];
  layers: { id: number; name: string }[];
  onValueChanged: (value?: number) => void;
}

const fieldStyles = "flex min-w-0 flex-col gap-1.5";
const labelStyles = "text-sm font-medium";
const controlStyles =
  "h-10 w-full min-w-0 rounded-lg border border-base-content/15 bg-base-200 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

const defaultLabel = (values: BehaviorParameterValueDescription[]) => {
  if (values.some((v) => v.hidUsage)) return "Key or media";
  if (values.some((v) => v.layerId)) return "Layer";
  if (values.length > 0 && values.every((v) => v.constant !== undefined)) {
    return "Value";
  }
  return values.find((v) => v.name)?.name || "Value";
};

export const ParameterValuePicker = ({
  label,
  value,
  values,
  layers,
  onValueChanged,
}: ParameterValuePickerProps) => {
  const inputId = useId();
  const fieldLabel = label ?? defaultLabel(values);

  if (values.length == 0) {
    return <></>;
  } else if (values.every((v) => v.constant !== undefined)) {
    return (
      <div className={fieldStyles}>
        <span className={labelStyles}>{fieldLabel}</span>
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => {
            const selected = v.constant === value;
            return (
              <button
                key={v.constant}
                type="button"
                aria-pressed={selected}
                title={v.name}
                onClick={() => onValueChanged(v.constant)}
                className={`flex min-h-9 items-center justify-center rounded-lg border px-3 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                  selected
                    ? "border-primary bg-primary font-medium text-primary-content"
                    : "border-base-content/15 bg-base-200 hover:border-primary hover:text-primary"
                }`}
              >
                {v.name}
              </button>
            );
          })}
        </div>
      </div>
    );
  } else if (values.length == 1) {
    if (values[0].range) {
      return (
        <div className={fieldStyles}>
          <label htmlFor={inputId} className={labelStyles}>
            {fieldLabel}
          </label>
          <input
            id={inputId}
            type="number"
            className={controlStyles}
            min={values[0].range.min}
            max={values[0].range.max}
            value={value ?? ""}
            onChange={(e) =>
              onValueChanged(
                e.target.value === "" ? undefined : parseInt(e.target.value)
              )
            }
          />
          <p className="text-xs text-base-content/55">
            {values[0].name} · {values[0].range.min}–{values[0].range.max}
          </p>
        </div>
      );
    } else if (values[0].hidUsage) {
      return (
        <HidUsagePicker
          onValueChanged={onValueChanged}
          label={fieldLabel}
          value={value}
          usagePages={[
            { id: 7, min: 4, max: values[0].hidUsage.keyboardMax },
            { id: 12, max: values[0].hidUsage.consumerMax },
          ]}
        />
      );
    } else if (values[0].layerId) {
      return (
        <div className={fieldStyles}>
          <span className={labelStyles}>{fieldLabel}</span>
          <div className="flex flex-wrap gap-1.5">
            {layers.map(({ name, id }, index) => {
              const selected = id === value;
              const label = name?.trim() ? name : `Layer ${index}`;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  title={label}
                  onClick={() => onValueChanged(id)}
                  className={`flex min-h-9 items-center justify-center rounded-lg border px-3 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                    selected
                      ? "border-primary bg-primary font-medium text-primary-content"
                      : "border-base-content/15 bg-base-200 hover:border-primary hover:text-primary"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      );
    }
  } else {
    console.warn("Not sure how to handle", values);
    return (
      <p className="text-sm text-base-content/60">
        This parameter type is not supported in this editor.
      </p>
    );
  }

  return <></>;
};
