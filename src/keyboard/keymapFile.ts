import type { GetBehaviorDetailsResponse } from "@zmkfirmware/zmk-studio-ts-client/behaviors";
import type {
  BehaviorBinding,
  Keymap,
  PhysicalLayout,
} from "@zmkfirmware/zmk-studio-ts-client/keymap";

export const KEYMAP_FILE_FORMAT = "zmk-gui-keymap";
export const KEYMAP_FILE_VERSION = 1;
export const MAX_KEYMAP_FILE_SIZE = 5 * 1024 * 1024;

type BehaviorMap = Record<number, GetBehaviorDetailsResponse>;

export interface KeymapFileBehavior {
  displayName: string;
}

export interface KeymapFileLayer {
  id: number;
  name: string;
  bindings: BehaviorBinding[];
}

export interface KeymapFile {
  format: typeof KEYMAP_FILE_FORMAT;
  version: typeof KEYMAP_FILE_VERSION;
  savedAt: string;
  layout: string;
  keyCount: number;
  layers: KeymapFileLayer[];
  behaviors: Record<string, KeymapFileBehavior>;
}

export interface LayerParameterFlags {
  param1: boolean;
  param2: boolean;
}

export interface PlannedBinding extends BehaviorBinding {
  layerParam1: boolean;
  layerParam2: boolean;
}

export interface KeymapImportPlan {
  layoutName: string;
  keyCount: number;
  layers: Array<{ name: string; bindings: PlannedBinding[] }>;
  layersToAdd: number;
  layersToRemove: number;
}

export interface BuildKeymapFileOptions {
  layout: PhysicalLayout;
  keymap: Keymap;
  behaviors: BehaviorMap;
  now?: Date;
}

export interface PlanKeymapImportOptions {
  file: KeymapFile;
  layout: PhysicalLayout;
  keymap: Keymap;
  behaviors: BehaviorMap;
}

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const asNonNegativeInteger = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;

const parseBinding = (
  value: unknown,
  layerLabel: string,
  keyPosition: number
): BehaviorBinding => {
  const record = asRecord(value);
  const behaviorId = asNonNegativeInteger(record?.behaviorId);
  const param1 = asNonNegativeInteger(record?.param1);
  const param2 = asNonNegativeInteger(record?.param2);

  if (behaviorId === undefined || param1 === undefined || param2 === undefined) {
    throw new Error(
      `Layer “${layerLabel}”, key ${keyPosition + 1} does not contain a valid binding.`
    );
  }

  return { behaviorId, param1, param2 };
};

export function parseKeymapFile(text: string): KeymapFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }

  const file = asRecord(raw);
  if (!file || file.format !== KEYMAP_FILE_FORMAT) {
    throw new Error("This file is not a ZMK Studio keymap backup.");
  }
  if (file.version !== KEYMAP_FILE_VERSION) {
    throw new Error(
      `This keymap file uses format version ${String(
        file.version
      )}, but this app supports version ${KEYMAP_FILE_VERSION}.`
    );
  }

  const layout = file.layout;
  if (typeof layout !== "string" || !layout.trim()) {
    throw new Error("This keymap file does not name a keyboard layout.");
  }

  const keyCount = asNonNegativeInteger(file.keyCount);
  if (keyCount === undefined || keyCount < 1) {
    throw new Error("This keymap file has an invalid key count.");
  }

  const rawBehaviors = asRecord(file.behaviors);
  if (!rawBehaviors) {
    throw new Error("This keymap file is missing its binding type information.");
  }
  const behaviors: Record<string, KeymapFileBehavior> = {};
  for (const [id, value] of Object.entries(rawBehaviors)) {
    if (!/^\d+$/.test(id)) continue;
    const record = asRecord(value);
    const displayName = record?.displayName;
    if (typeof displayName !== "string" || !displayName.trim()) {
      throw new Error("This keymap file has an invalid binding type entry.");
    }
    behaviors[id] = { displayName };
  }

  const rawLayers = file.layers;
  if (!Array.isArray(rawLayers) || rawLayers.length === 0) {
    throw new Error("This keymap file does not contain any layers.");
  }

  const seenLayerIds = new Set<number>();
  const layers: KeymapFileLayer[] = rawLayers.map((value, index) => {
    const record = asRecord(value);
    if (!record) {
      throw new Error(`Layer ${index + 1} is not valid.`);
    }

    const id = asNonNegativeInteger(record.id);
    if (id === undefined) {
      throw new Error(`Layer ${index + 1} has an invalid id.`);
    }
    if (seenLayerIds.has(id)) {
      throw new Error(`This file contains more than one layer with id ${id}.`);
    }
    seenLayerIds.add(id);

    const name =
      typeof record.name === "string" ? record.name : `Layer ${index}`;
    const rawBindings = record.bindings;
    if (!Array.isArray(rawBindings)) {
      throw new Error(`Layer “${name}” does not contain key bindings.`);
    }
    if (rawBindings.length !== keyCount) {
      throw new Error(
        `Layer “${name}” has ${rawBindings.length} key${
          rawBindings.length === 1 ? "" : "s"
        }, but the file says ${keyCount}.`
      );
    }

    return {
      id,
      name,
      bindings: rawBindings.map((binding, keyPosition) =>
        parseBinding(binding, name, keyPosition)
      ),
    };
  });

  return {
    format: KEYMAP_FILE_FORMAT,
    version: KEYMAP_FILE_VERSION,
    savedAt: typeof file.savedAt === "string" ? file.savedAt : "",
    layout,
    keyCount,
    layers,
    behaviors,
  };
}

export function buildKeymapFile({
  layout,
  keymap,
  behaviors,
  now = new Date(),
}: BuildKeymapFileOptions): KeymapFile {
  for (const layer of keymap.layers) {
    if (layer.bindings.length !== layout.keys.length) {
      throw new Error(
        "The keyboard reported a keymap that does not match its layout. Reconnect and try again."
      );
    }
  }

  const behaviorEntries: Record<string, KeymapFileBehavior> = {};
  const layers: KeymapFileLayer[] = keymap.layers.map((layer, layerIndex) => {
    const label = layer.name || `Layer ${layerIndex}`;
    const bindings = layer.bindings.map((binding, keyPosition) => {
      const details = behaviors[binding.behaviorId];
      if (!details) {
        throw new Error(
          `Cannot save while binding type details are still loading (layer “${label}”, key ${
            keyPosition + 1
          }). Wait a moment and try again.`
        );
      }
      behaviorEntries[String(binding.behaviorId)] = {
        displayName: details.displayName,
      };
      return {
        behaviorId: binding.behaviorId,
        param1: binding.param1,
        param2: binding.param2,
      };
    });
    return { id: layer.id, name: layer.name || "", bindings };
  });

  return {
    format: KEYMAP_FILE_FORMAT,
    version: KEYMAP_FILE_VERSION,
    savedAt: now.toISOString(),
    layout: layout.name,
    keyCount: layout.keys.length,
    layers,
    behaviors: behaviorEntries,
  };
}

export const layerParameterFlags = (
  behavior: GetBehaviorDetailsResponse
): LayerParameterFlags => ({
  param1: behavior.metadata.some((set) =>
    set.param1.some((value) => value.layerId !== undefined)
  ),
  param2: behavior.metadata.some((set) =>
    set.param2.some((value) => value.layerId !== undefined)
  ),
});

export function fitLayerName(name: string, maxLength: number): string {
  if (maxLength <= 0) return name;
  const characters = Array.from(name);
  return characters.length <= maxLength
    ? name
    : characters.slice(0, maxLength).join("");
}

export function suggestedKeymapFileName(
  layoutName: string,
  now = new Date()
): string {
  const slug =
    layoutName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "keyboard";
  return `zmk-${slug}-${now.toISOString().slice(0, 10)}.json`;
}

export function planKeymapImport({
  file,
  layout,
  keymap,
  behaviors,
}: PlanKeymapImportOptions): KeymapImportPlan {
  if (file.layout !== layout.name) {
    throw new Error(
      `This file was saved for “${file.layout}”, but the active physical layout is “${layout.name}”. Switch physical layouts and try again.`
    );
  }
  if (file.keyCount !== layout.keys.length) {
    throw new Error(
      `This file is for a keyboard with ${file.keyCount} keys, but “${layout.name}” has ${layout.keys.length}.`
    );
  }

  const maxLayers = keymap.layers.length + keymap.availableLayers;
  if (file.layers.length > maxLayers) {
    throw new Error(
      `This file has ${file.layers.length} layers, but this keyboard can hold at most ${maxLayers}.`
    );
  }

  const targetBehaviorsByName = new Map<string, number[]>();
  for (const behavior of Object.values(behaviors)) {
    const ids = targetBehaviorsByName.get(behavior.displayName) ?? [];
    ids.push(behavior.id);
    targetBehaviorsByName.set(behavior.displayName, ids);
  }
  for (const ids of targetBehaviorsByName.values()) ids.sort((a, b) => a - b);

  let detailsLoading = false;
  for (const layer of keymap.layers) {
    for (const binding of layer.bindings) {
      if (!behaviors[binding.behaviorId]) {
        detailsLoading = true;
        break;
      }
    }
    if (detailsLoading) break;
  }

  const fileLayerIndexes = new Map<number, number>();
  file.layers.forEach((layer, index) => fileLayerIndexes.set(layer.id, index));

  const behaviorCache = new Map<
    number,
    { targetId: number; layerParam1: boolean; layerParam2: boolean }
  >();
  const resolveBehavior = (
    sourceId: number,
    layerLabel: string,
    keyPosition: number
  ) => {
    const cached = behaviorCache.get(sourceId);
    if (cached) return cached;

    const source = file.behaviors[String(sourceId)];
    if (!source) {
      throw new Error(
        `Layer “${layerLabel}”, key ${
          keyPosition + 1
        } uses a binding type that is not described in this file.`
      );
    }

    const candidates = targetBehaviorsByName.get(source.displayName);
    if (!candidates || candidates.length === 0) {
      throw new Error(
        detailsLoading
          ? "Binding type details are still loading. Wait a moment and try again."
          : `This keyboard does not support the binding type “${source.displayName}”.`
      );
    }

    const targetId = candidates.includes(sourceId) ? sourceId : candidates[0];
    const details = behaviors[targetId];
    if (!details) {
      throw new Error(
        "Binding type details are still loading. Wait a moment and try again."
      );
    }

    const flags = layerParameterFlags(details);
    const resolved = {
      targetId,
      layerParam1: flags.param1,
      layerParam2: flags.param2,
    };
    behaviorCache.set(sourceId, resolved);
    return resolved;
  };

  const layers = file.layers.map((layer, layerIndex) => {
    const label = layer.name || `Layer ${layerIndex}`;
    const bindings = layer.bindings.map((binding, keyPosition) => {
      const resolved = resolveBehavior(
        binding.behaviorId,
        label,
        keyPosition
      );
      const remap = (value: number, isLayer: boolean) => {
        if (!isLayer) return value;
        const index = fileLayerIndexes.get(value);
        if (index === undefined) {
          throw new Error(
            `Layer “${label}”, key ${
              keyPosition + 1
            } refers to a layer that is not in this file.`
          );
        }
        return index;
      };
      return {
        behaviorId: resolved.targetId,
        param1: remap(binding.param1, resolved.layerParam1),
        param2: remap(binding.param2, resolved.layerParam2),
        layerParam1: resolved.layerParam1,
        layerParam2: resolved.layerParam2,
      };
    });
    return {
      name: fitLayerName(layer.name, keymap.maxLayerNameLength),
      bindings,
    };
  });

  return {
    layoutName: layout.name,
    keyCount: file.keyCount,
    layers,
    layersToAdd: Math.max(0, file.layers.length - keymap.layers.length),
    layersToRemove: Math.max(0, keymap.layers.length - file.layers.length),
  };
}

export function resolvePlannedBinding(
  binding: PlannedBinding,
  layerIds: number[]
): BehaviorBinding {
  const resolve = (value: number, isLayer: boolean) => {
    if (!isLayer) return value;
    const layerId = layerIds[value];
    if (layerId === undefined) {
      throw new Error(
        "This keymap refers to a layer that is not available on the keyboard."
      );
    }
    return layerId;
  };

  return {
    behaviorId: binding.behaviorId,
    param1: resolve(binding.param1, binding.layerParam1),
    param2: resolve(binding.param2, binding.layerParam2),
  };
}
