import type {
  BehaviorParameterValueDescription,
  GetBehaviorDetailsResponse,
} from "@zmkfirmware/zmk-studio-ts-client/behaviors";
import type { BehaviorBinding } from "@zmkfirmware/zmk-studio-ts-client/keymap";
import { hid_usage_get_binding_labels } from "../hid-usages";

export type BindingGroup = "keys" | "layers" | "other";

export const BINDING_GROUPS: ReadonlyArray<{
  id: BindingGroup;
  label: string;
}> = [
  { id: "keys", label: "Keys & media" },
  { id: "layers", label: "Layers" },
  { id: "other", label: "Other behaviors" },
];

const parametersFor = (behavior?: GetBehaviorDetailsResponse) =>
  behavior?.metadata.flatMap((set) => [...set.param1, ...set.param2]) ?? [];

export const bindingGroup = (
  behavior?: GetBehaviorDetailsResponse
): BindingGroup => {
  const parameters = parametersFor(behavior);
  if (parameters.some((parameter) => parameter.hidUsage)) return "keys";
  if (parameters.some((parameter) => parameter.layerId)) return "layers";
  return "other";
};

export interface BindingSummary {
  title: string;
  detail?: string;
  group: BindingGroup;
}

const detailFor = (
  value: number | undefined,
  parameters: BehaviorParameterValueDescription[],
  layers: { id: number; name: string }[]
): string | undefined => {
  if (value === undefined) return undefined;

  if (parameters.some((parameter) => parameter.hidUsage)) {
    return hid_usage_get_binding_labels(value).long ?? undefined;
  }

  if (parameters.some((parameter) => parameter.layerId)) {
    const layer = layers.find((candidate) => candidate.id === value);
    return layer ? layer.name : value ? `Layer ${value}` : undefined;
  }

  const constant = parameters.find(
    (parameter) => parameter.constant !== undefined && parameter.constant === value
  );
  if (constant) return constant.name;

  const range = parameters.find((parameter) => parameter.range);
  if (range?.range) return `${range.name}: ${value}`;

  return undefined;
};

export const summarizeBinding = (
  binding: BehaviorBinding,
  behaviors: Record<number, GetBehaviorDetailsResponse>,
  layers: { id: number; name: string }[]
): BindingSummary => {
  const behavior = behaviors[binding.behaviorId];
  const parameters = parametersFor(behavior);
  const detail = detailFor(binding.param1, parameters, layers);

  return {
    title: behavior?.displayName || "Unknown behavior",
    detail,
    group: bindingGroup(behavior),
  };
};
