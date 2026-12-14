import {
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Request, RequestResponse } from "@zmkfirmware/zmk-studio-ts-client";
import { call_rpc } from "../rpc/logging";
import {
  PhysicalLayout,
  Keymap,
  Layer,
  SetLayerBindingResponse,
  SetLayerPropsResponse,
  BehaviorBinding,
} from "@zmkfirmware/zmk-studio-ts-client/keymap";
import type { GetBehaviorDetailsResponse } from "@zmkfirmware/zmk-studio-ts-client/behaviors";

import { LayerPicker } from "./LayerPicker";
import { KeymapFileSection } from "./KeymapFileSection";
import type { KeymapFileStatus } from "./KeymapFileSection";
import {
  buildKeymapFile,
  fitLayerName,
  MAX_KEYMAP_FILE_SIZE,
  parseKeymapFile,
  planKeymapImport,
  resolvePlannedBinding,
  suggestedKeymapFileName,
} from "./keymapFile";
import type { KeymapImportPlan } from "./keymapFile";
import { ConfirmDialog } from "../misc/ConfirmDialog";
import { PhysicalLayoutPicker } from "./PhysicalLayoutPicker";
import { Keymap as KeymapComp } from "./Keymap";
import { BindingInspector } from "./BindingInspector";
import { summarizeBinding } from "./bindingSummary";
import { useConnectedDeviceData } from "../rpc/useConnectedDeviceData";
import { ConnectionContext } from "../rpc/ConnectionContext";
import { UndoRedoContext } from "../undoRedo";
import { produce } from "immer";
import { LockStateContext } from "../rpc/LockStateContext";
import { LockState } from "@zmkfirmware/zmk-studio-ts-client/core";
import { deserializeLayoutZoom, LayoutZoom } from "./layoutZoom";
import { useLocalStorageState } from "../misc/useLocalStorageState";
import {
  ChevronRight,
  Github,
  Keyboard as KeyboardIcon,
  Layers,
  Loader2,
  MousePointerClick,
  PanelBottomClose,
  PanelBottomOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

const keymapRequest = { keymap: { getKeymap: true } };
const keymapFromResponse = (response: RequestResponse) =>
  response.keymap?.getKeymap;

type BehaviorMap = Record<number, GetBehaviorDetailsResponse>;

type WorkspaceTab = "keyboard" | "layers" | "binding";

const WORKSPACE_TABS: ReadonlyArray<{
  id: WorkspaceTab;
  label: string;
  icon: typeof KeyboardIcon;
}> = [
  { id: "keyboard", label: "Keyboard", icon: KeyboardIcon },
  { id: "layers", label: "Layers", icon: Layers },
  { id: "binding", label: "Binding", icon: MousePointerClick },
];

export interface KeyboardProps {
  onError: (error: unknown) => void;
}

function useBehaviors(onError: (error: unknown) => void): BehaviorMap {
  const connection = useContext(ConnectionContext);
  const lockState = useContext(LockStateContext);

  const [behaviors, setBehaviors] = useState<BehaviorMap>({});

  useEffect(() => {
    if (
      !connection.conn ||
      lockState != LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED
    ) {
      setBehaviors({});
      return;
    }

    async function startRequest() {
      setBehaviors({});

      if (!connection.conn) {
        return;
      }

      const get_behaviors: Request = {
        behaviors: { listAllBehaviors: true },
        requestId: 0,
      };

      const behavior_list = await call_rpc(connection.conn, get_behaviors);
      if (!ignore) {
        const behavior_map: BehaviorMap = {};
        for (const behaviorId of behavior_list.behaviors?.listAllBehaviors
          ?.behaviors || []) {
          if (ignore) {
            break;
          }
          const details_req = {
            behaviors: { getBehaviorDetails: { behaviorId } },
            requestId: 0,
          };
          const behavior_details = await call_rpc(connection.conn, details_req);
          const dets: GetBehaviorDetailsResponse | undefined =
            behavior_details?.behaviors?.getBehaviorDetails;

          if (dets) {
            behavior_map[dets.id] = dets;
          }
        }

        if (!ignore) {
          setBehaviors(behavior_map);
        }
      }
    }

    let ignore = false;
    startRequest().catch((error) => {
      if (!ignore) onError(error);
    });

    return () => {
      ignore = true;
    };
  }, [connection, lockState, onError]);

  return behaviors;
}

function useLayouts(onError: (error: unknown) => void): [
  PhysicalLayout[] | undefined,
  React.Dispatch<SetStateAction<PhysicalLayout[] | undefined>>,
  number,
  React.Dispatch<SetStateAction<number>>
] {
  const connection = useContext(ConnectionContext);
  const lockState = useContext(LockStateContext);

  const [layouts, setLayouts] = useState<PhysicalLayout[] | undefined>(
    undefined
  );
  const [selectedPhysicalLayoutIndex, setSelectedPhysicalLayoutIndex] =
    useState<number>(0);

  useEffect(() => {
    if (
      !connection.conn ||
      lockState != LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED
    ) {
      setLayouts(undefined);
      return;
    }

    async function startRequest() {
      setLayouts(undefined);

      if (!connection.conn) {
        return;
      }

      const response = await call_rpc(connection.conn, {
        keymap: { getPhysicalLayouts: true },
      });

      if (!ignore) {
        setLayouts(response?.keymap?.getPhysicalLayouts?.layouts);
        setSelectedPhysicalLayoutIndex(
          response?.keymap?.getPhysicalLayouts?.activeLayoutIndex || 0
        );
      }
    }

    let ignore = false;
    startRequest().catch((error) => {
      if (!ignore) onError(error);
    });

    return () => {
      ignore = true;
    };
  }, [connection, lockState, onError]);

  return [
    layouts,
    setLayouts,
    selectedPhysicalLayoutIndex,
    setSelectedPhysicalLayoutIndex,
  ];
}

export default function Keyboard({ onError }: KeyboardProps) {
  const [pickerVersion, setPickerVersion] = useState(0);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("keyboard");
  const [layersCollapsed, setLayersCollapsed] = useState(false);
  const [bindingCollapsed, setBindingCollapsed] = useState(false);
  const [
    layouts,
    ,
    selectedPhysicalLayoutIndex,
    setSelectedPhysicalLayoutIndex,
  ] = useLayouts(onError);
  const [keymap, updateKeymap] = useConnectedDeviceData<Keymap>(
    keymapRequest,
    keymapFromResponse,
    true
  );

  const [keymapScale, setKeymapScale] = useLocalStorageState<LayoutZoom>(
    "keymapScale",
    "auto",
    {
      deserialize: deserializeLayoutZoom,
    }
  );

  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number>(0);
  const [selectedKeyPosition, setSelectedKeyPosition] = useState<
    number | undefined
  >(undefined);
  const [fileStatus, setFileStatus] = useState<KeymapFileStatus>({
    tone: "neutral",
    text: "",
  });
  const [fileAction, setFileAction] = useState<
    "idle" | "reading" | "importing"
  >("idle");
  const [pendingImport, setPendingImport] = useState<{
    plan: KeymapImportPlan;
    fileName: string;
  } | null>(null);
  const behaviors = useBehaviors(onError);

  const conn = useContext(ConnectionContext);
  const lockState = useContext(LockStateContext);
  const undoRedo = useContext(UndoRedoContext);
  const keymapRef = useRef(keymap);
  keymapRef.current = keymap;
  const layoutRef = useRef(selectedPhysicalLayoutIndex);
  layoutRef.current = selectedPhysicalLayoutIndex;
  const currentLockState = useRef(lockState);
  currentLockState.current = lockState;
  const session = useRef({ conn, active: true });
  if (session.current.conn !== conn) {
    session.current = { conn, active: true };
  }
  const activeSession = session.current;
  const isCurrentSession = () =>
    session.current === activeSession &&
    activeSession.active &&
    !conn.signal?.aborted;
  const setKeymap = (next: SetStateAction<Keymap | undefined>) => {
    const value =
      typeof next === "function" ? next(keymapRef.current) : next;
    keymapRef.current = value;
    updateKeymap(value);
  };

  useEffect(() => {
    activeSession.active = true;
    setSelectedLayerIndex(0);
    setSelectedKeyPosition(undefined);
    setActiveTab("keyboard");
    setPendingImport(null);
    setFileAction("idle");
    setFileStatus({ tone: "neutral", text: "" });
    setPickerVersion((version) => version + 1);
    return () => {
      activeSession.active = false;
    };
  }, [activeSession]);

  // Check both sides of an RPC so a reply from an old session cannot update this UI.
  const request = async (req: Omit<Request, "requestId">) => {
    try {
      if (
        !isCurrentSession() ||
        !conn.conn ||
        currentLockState.current !==
          LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED
      ) {
        throw new Error("Keyboard is disconnected or locked");
      }
      const response = await call_rpc(conn.conn, req);
      if (!isCurrentSession()) throw new Error("Keyboard session changed");
      return response;
    } catch (error) {
      if (isCurrentSession()) onError(error);
      throw error;
    }
  };

  const runActionAsync = async (
    action: () => Promise<() => Promise<void>>
  ) => {
    if (!undoRedo) throw new Error("Undo and redo are unavailable.");
    await undoRedo(async () => {
      try {
        const undo = await action();
        return async () => {
          try {
            await undo();
          } catch (error) {
            if (isCurrentSession()) {
              onError(error);
              setPickerVersion((version) => version + 1);
            }
            throw error;
          }
        };
      } catch (error) {
        if (isCurrentSession()) {
          onError(error);
          setPickerVersion((version) => version + 1);
        }
        throw error;
      }
    });
  };

  const runAction = (action: () => Promise<() => Promise<void>>) => {
    void runActionAsync(action).catch((error) => {
      if (isCurrentSession()) onError(error);
    });
  };

  const doSelectPhysicalLayout = (index: number) => {
    const select = async (index: number) => {
      const response = await request({
        keymap: { setActivePhysicalLayout: index },
      });
      const next = response.keymap?.setActivePhysicalLayout?.ok;
      if (!next) throw new Error("Failed to change physical layout");
      setKeymap(next);
      layoutRef.current = index;
      setSelectedPhysicalLayoutIndex(index);
      setSelectedKeyPosition(undefined);
    };
    runAction(async () => {
      const previous = layoutRef.current;
      await select(index);
      return () => select(previous);
    });
  };

  const doUpdateBinding = (binding: BehaviorBinding) => {
    const layerId = keymap?.layers[selectedLayerIndex]?.id;
    const keyPosition = selectedKeyPosition;
    if (layerId === undefined || keyPosition === undefined) return;
    const update = async (binding: BehaviorBinding) => {
      const response = await request({
        keymap: {
          setLayerBinding: { layerId, keyPosition, binding },
        },
      });
      if (
        response.keymap?.setLayerBinding !==
        SetLayerBindingResponse.SET_LAYER_BINDING_RESP_OK
      ) {
        throw new Error(
          "Failed to set binding: " + response.keymap?.setLayerBinding
        );
      }
      setKeymap(
        produce((draft: Keymap | undefined) => {
          const layer = draft?.layers.find((layer) => layer.id === layerId);
          if (layer) layer.bindings[keyPosition] = binding;
        })
      );
    };
    runAction(async () => {
      const previous = keymapRef.current?.layers.find(
        (layer) => layer.id === layerId
      )?.bindings[keyPosition];
      if (!previous) throw new Error("Selected key is no longer available");
      await update(binding);
      return () => update(previous);
    });
  };

  const layerInfos = useMemo(
    () =>
      keymap?.layers.map((layer, index) => ({
        id: layer.id,
        name: layer.name || index.toLocaleString(),
      })) ?? [],
    [keymap]
  );

  const selectedBinding = useMemo(() => {
    if (
      keymap == null ||
      selectedKeyPosition == null ||
      !keymap.layers[selectedLayerIndex]
    ) {
      return null;
    }

    return keymap.layers[selectedLayerIndex].bindings[selectedKeyPosition];
  }, [keymap, selectedLayerIndex, selectedKeyPosition]);

  const selectedSummary = useMemo(
    () =>
      selectedBinding
        ? summarizeBinding(selectedBinding, behaviors, layerInfos)
        : undefined,
    [selectedBinding, behaviors, layerInfos]
  );

  const moveLayer = (start: number, end: number) => {
    const move = async (startIndex: number, destIndex: number) => {
      const response = await request({
        keymap: { moveLayer: { startIndex, destIndex } },
      });
      const next = response.keymap?.moveLayer?.ok;
      if (!next) throw new Error("Failed to move layer");
      setKeymap(next);
      setSelectedLayerIndex(destIndex);
    };
    runAction(async () => {
      await move(start, end);
      return () => move(end, start);
    });
  };

  const deleteLayer = async (layerIndex: number) => {
    const response = await request({
      keymap: { removeLayer: { layerIndex } },
    });
    if (!response.keymap?.removeLayer?.ok)
      throw new Error("Failed to remove layer");
    setKeymap(
      produce((draft: Keymap | undefined) => {
        if (!draft) return;
        draft.layers.splice(layerIndex, 1);
        draft.availableLayers++;
      })
    );
    setSelectedLayerIndex((index) =>
      Math.max(
        0,
        Math.min(index, (keymapRef.current?.layers.length ?? 1) - 1)
      )
    );
  };

  const addLayer = () =>
    runAction(async () => {
      const response = await request({ keymap: { addLayer: {} } });
      const added = response.keymap?.addLayer?.ok;
      if (!added) throw new Error("Failed to add layer");
      setKeymap(
        produce((draft: Keymap | undefined) => {
          if (!draft) return;
          draft.layers.splice(added.index, 0, added.layer!);
          draft.availableLayers--;
        })
      );
      setSelectedLayerIndex(added.index);
      return () => deleteLayer(added.index);
    });

  const removeLayer = () => {
    const selectedId = keymap?.layers[selectedLayerIndex]?.id;
    runAction(async () => {
      const index =
        keymapRef.current?.layers.findIndex(
          (layer) => layer.id === selectedId
        ) ?? -1;
      if (index < 0 || selectedId === undefined)
        throw new Error("Selected layer is no longer available");
      await deleteLayer(index);
      return async () => {
        const response = await request({
          keymap: { restoreLayer: { layerId: selectedId, atIndex: index } },
        });
        const restored = response.keymap?.restoreLayer?.ok;
        if (!restored) throw new Error("Failed to restore layer");
        setKeymap(
          produce((draft: Keymap | undefined) => {
            if (!draft) return;
            draft.layers.splice(index, 0, restored);
            draft.availableLayers--;
          })
        );
        setSelectedLayerIndex(index);
      };
    });
  };

  const changeLayerName = (id: number, _oldName: string, newName: string) => {
    const changeName = async (name: string) => {
      const response = await request({
        keymap: { setLayerProps: { layerId: id, name } },
      });
      if (
        response.keymap?.setLayerProps !==
        SetLayerPropsResponse.SET_LAYER_PROPS_RESP_OK
      ) {
        throw new Error("Failed to change layer name");
      }
      setKeymap(
        produce((draft: Keymap | undefined) => {
          const layer = draft?.layers.find((layer) => layer.id === id);
          if (layer) layer.name = name;
        })
      );
    };
    runAction(async () => {
      const previous = keymapRef.current?.layers.find(
        (layer) => layer.id === id
      )?.name;
      if (previous === undefined)
        throw new Error("Selected layer is no longer available");
      await changeName(newName);
      return () => changeName(previous);
    });
  };

  useEffect(() => {
    if (!keymap?.layers) return;

    const layers = keymap.layers.length - 1;

    if (selectedLayerIndex > layers) {
      setSelectedLayerIndex(layers);
    }
  }, [keymap, selectedLayerIndex]);

  if (!keymap || !layouts) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center bg-base-300 p-6 text-center">
        <div
          role="status"
          aria-live="polite"
          className="flex max-w-sm flex-col items-center gap-3 text-base-content/70"
        >
          <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
          <div>
            <p className="font-semibold text-base-content">Loading keymap…</p>
            <p className="mt-1 text-sm leading-6">
              Reading layers, keys, and behaviors from your keyboard.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const selectedLayout = layouts[selectedPhysicalLayoutIndex];
  if (!selectedLayout) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center bg-base-300 p-6 text-center">
        <div className="max-w-sm">
          <p className="font-semibold">No keyboard layout reported</p>
          <p className="mt-1 text-sm leading-6 text-base-content/65">
            Reconnect your keyboard and try again.
          </p>
        </div>
      </div>
    );
  }

  const fetchKeymap = async () => {
    const response = await request({ keymap: { getKeymap: true } });
    const next = response.keymap?.getKeymap;
    if (!next) throw new Error("Failed to read the keymap from the keyboard.");
    return next;
  };

  const sameBinding = (a: BehaviorBinding, b: BehaviorBinding) =>
    a.behaviorId === b.behaviorId &&
    a.param1 === b.param1 &&
    a.param2 === b.param2;

  const writeLayer = async (
    layerId: number,
    name: string,
    bindings: BehaviorBinding[],
    knownLayer?: Layer
  ) => {
    if (!knownLayer || knownLayer.name !== name) {
      const response = await request({
        keymap: { setLayerProps: { layerId, name } },
      });
      if (
        response.keymap?.setLayerProps !==
        SetLayerPropsResponse.SET_LAYER_PROPS_RESP_OK
      ) {
        throw new Error("Failed to update a layer name.");
      }
    }

    for (let keyPosition = 0; keyPosition < bindings.length; keyPosition++) {
      const binding = bindings[keyPosition];
      const previous = knownLayer?.bindings[keyPosition];
      if (previous && sameBinding(previous, binding)) continue;
      const response = await request({
        keymap: { setLayerBinding: { layerId, keyPosition, binding } },
      });
      if (
        response.keymap?.setLayerBinding !==
        SetLayerBindingResponse.SET_LAYER_BINDING_RESP_OK
      ) {
        throw new Error("Failed to update a key binding.");
      }
    }
  };

  const restoreKeymap = async (snapshot: Keymap) => {
    try {
      const current = await fetchKeymap();
      const targetCount = snapshot.layers.length;

      for (
        let index = current.layers.length - 1;
        index >= targetCount;
        index--
      ) {
        const response = await request({
          keymap: { removeLayer: { layerIndex: index } },
        });
        if (!response.keymap?.removeLayer?.ok) {
          throw new Error("Failed to remove a layer.");
        }
      }

      const knownLayers: Array<Layer | undefined> = current.layers.slice(
        0,
        targetCount
      );
      const layerIds = knownLayers.map((layer) => layer!.id);

      for (
        let index = current.layers.length;
        index < targetCount;
        index++
      ) {
        const snapshotLayer = snapshot.layers[index];
        const response = await request({
          keymap: {
            restoreLayer: {
              layerId: snapshotLayer.id,
              atIndex: index,
            },
          },
        });
        const restored = response.keymap?.restoreLayer?.ok;
        if (!restored) {
          throw new Error("Failed to restore a layer.");
        }
        if (restored.id !== snapshotLayer.id) {
          throw new Error(
            "The keyboard restored a layer with an unexpected id."
          );
        }
        knownLayers[index] = restored;
        layerIds[index] = restored.id;
      }

      for (let index = 0; index < targetCount; index++) {
        const layer = snapshot.layers[index];
        await writeLayer(
          layerIds[index],
          fitLayerName(layer.name, snapshot.maxLayerNameLength),
          layer.bindings,
          knownLayers[index]
        );
      }
    } finally {
      try {
        const next = await fetchKeymap();
        setKeymap(next);
        setPickerVersion((version) => version + 1);
      } catch {
        // request() already reports fetch failures for the active session.
      }
    }
  };

  const applyImportPlan = async (plan: KeymapImportPlan) => {
    const before = keymapRef.current;
    if (!before) throw new Error("Keymap is not available.");

    try {
      const targetCount = plan.layers.length;

      for (
        let index = before.layers.length - 1;
        index >= targetCount;
        index--
      ) {
        const response = await request({
          keymap: { removeLayer: { layerIndex: index } },
        });
        if (!response.keymap?.removeLayer?.ok) {
          throw new Error("Failed to remove a layer while loading the keymap.");
        }
      }

      const layerIds = before.layers
        .slice(0, targetCount)
        .map((layer) => layer.id);
      for (let index = before.layers.length; index < targetCount; index++) {
        const response = await request({ keymap: { addLayer: {} } });
        const added = response.keymap?.addLayer?.ok;
        if (!added?.layer) {
          throw new Error("Failed to add a layer while loading the keymap.");
        }
        if (added.index !== layerIds.length) {
          throw new Error(
            "The keyboard added a layer in an unexpected position."
          );
        }
        layerIds.push(added.layer.id);
      }

      for (let index = 0; index < targetCount; index++) {
        const plannedLayer = plan.layers[index];
        const bindings = plannedLayer.bindings.map((binding) =>
          resolvePlannedBinding(binding, layerIds)
        );
        await writeLayer(
          layerIds[index],
          plannedLayer.name,
          bindings,
          before.layers[index]
        );
      }

      const next = await fetchKeymap();
      setKeymap(next);
      setSelectedKeyPosition(undefined);
      setPickerVersion((version) => version + 1);
    } catch (error) {
      try {
        await restoreKeymap(before);
      } catch (rollbackError) {
        if (isCurrentSession()) onError(rollbackError);
      }
      throw error;
    }

    return () => restoreKeymap(before);
  };

  const exportKeymap = () => {
    const currentKeymap = keymapRef.current;
    if (!currentKeymap) return;

    try {
      const file = buildKeymapFile({
        layout: selectedLayout,
        keymap: currentKeymap,
        behaviors,
      });
      const fileName = suggestedKeymapFileName(selectedLayout.name);
      const blob = new Blob([JSON.stringify(file, null, 2) + "\n"], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFileStatus({ tone: "success", text: "Saved keymap file." });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setFileStatus({ tone: "error", text: message });
      onError(error);
    }
  };

  const importFile = async (file: File) => {
    setFileAction("reading");
    setFileStatus({ tone: "neutral", text: `Reading ${file.name}…` });
    try {
      if (file.size > MAX_KEYMAP_FILE_SIZE) {
        throw new Error("That file is too large to be a keymap backup.");
      }
      const currentKeymap = keymapRef.current;
      if (!currentKeymap) throw new Error("Keymap is not available.");
      const text = await file.text();
      const parsed = parseKeymapFile(text);
      const plan = planKeymapImport({
        file: parsed,
        layout: selectedLayout,
        keymap: currentKeymap,
        behaviors,
      });
      setPendingImport({ plan, fileName: file.name });
      setFileStatus({
        tone: "neutral",
        text: "Confirm import in dialog.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setFileStatus({ tone: "error", text: message });
      onError(error);
    } finally {
      setFileAction("idle");
    }
  };

  const loadPendingKeymap = async (plan: KeymapImportPlan) => {
    setFileAction("importing");
    setFileStatus({ tone: "neutral", text: "Loading keymap…" });
    try {
      await runActionAsync(() => applyImportPlan(plan));
      setFileStatus({
        tone: "success",
        text: "Loaded — press Save to keep.",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setFileStatus({ tone: "error", text: `Load failed: ${message}` });
    } finally {
      setFileAction("idle");
    }
  };

  const currentLayer = keymap.layers[selectedLayerIndex];
  const layerName = currentLayer?.name || "Unnamed layer";
  const paneVisibility = (tab: WorkspaceTab, collapsed = false) => {
    if (activeTab === tab) {
      return collapsed ? "flex flex-1 lg:hidden" : "flex flex-1";
    }
    return collapsed ? "hidden" : "hidden lg:flex";
  };
  // Desktop layout: layers panel full height on the left, keyboard on top
  // of the remaining column, binding inspector filling the bottom half.
  const gridColumns = layersCollapsed
    ? "lg:grid-cols-[minmax(0,1fr)]"
    : "lg:grid-cols-[16rem_minmax(0,1fr)]";
  const gridRows = bindingCollapsed
    ? "lg:grid-rows-[minmax(0,1fr)]"
    : "lg:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]";
  const centerColumn = layersCollapsed ? "lg:col-start-1" : "lg:col-start-2";
  const layersPlacement = bindingCollapsed
    ? "lg:col-start-1 lg:row-start-1"
    : "lg:col-start-1 lg:row-start-1 lg:row-span-2";

  return (
    <div
      className={`flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-base-300 text-base-content lg:grid ${gridColumns} ${gridRows}`}
    >
      <nav
        aria-label="Editor views"
        className="flex shrink-0 gap-1 border-b border-base-content/10 bg-base-100 p-1.5 lg:hidden"
      >
        {WORKSPACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={selected}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                selected
                  ? "bg-primary text-primary-content"
                  : "text-base-content/70 hover:bg-base-200 hover:text-base-content"
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
              {tab.id === "binding" && selectedBinding && (
                <span
                  className={`size-1.5 shrink-0 rounded-full ${
                    selected ? "bg-primary-content" : "bg-accent"
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      <aside
        id="workspace-layers"
        aria-label="Layout and layers"
        className={`${paneVisibility("layers", layersCollapsed)} min-h-0 min-w-0 flex-col border-base-content/10 bg-base-200 lg:border-r ${layersPlacement}`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-base-content/10 px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">Layout &amp; layers</h2>
            <p className="truncate text-xs text-base-content/55">
              Choose geometry and active layer
            </p>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          <div className="shrink-0">
            <PhysicalLayoutPicker
              layouts={layouts}
              selectedPhysicalLayoutIndex={selectedPhysicalLayoutIndex}
              onPhysicalLayoutClicked={doSelectPhysicalLayout}
            />
          </div>
          <LayerPicker
            layers={keymap.layers}
            selectedLayerIndex={selectedLayerIndex}
            onLayerClicked={setSelectedLayerIndex}
            onLayerMoved={moveLayer}
            canAdd={(keymap.availableLayers || 0) > 0}
            canRemove={(keymap.layers?.length || 0) > 1}
            onAddClicked={addLayer}
            onRemoveClicked={removeLayer}
            onLayerNameChanged={changeLayerName}
          />
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-base-content/10 px-4 py-2 text-[11px] text-base-content/40">
          <span className="truncate">
            Fork of{" "}
            <a
              href="https://zmk.studio/"
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 transition hover:text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              ZMK Studio
            </a>
          </span>
          <a
            href="https://github.com/WillGle/zmk-gui"
            target="_blank"
            rel="noreferrer"
            title="github.com/WillGle/zmk-gui"
            aria-label="GitHub repository WillGle/zmk-gui"
            className="inline-flex shrink-0 items-center gap-1.5 transition hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Github className="size-3.5" aria-hidden="true" />
            WillGle/zmk-gui
          </a>
        </div>
      </aside>

      <section
        id="workspace-keyboard"
        aria-label="Keyboard"
        className={`${paneVisibility("keyboard")} relative min-h-0 min-w-0 flex-col bg-base-300 ${centerColumn} lg:row-start-1`}
      >
        <div className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-base-content/10 bg-base-200 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label={
                layersCollapsed
                  ? "Expand layout and layers panel"
                  : "Collapse layout and layers panel"
              }
              title={
                layersCollapsed
                  ? "Expand layout and layers panel"
                  : "Collapse layout and layers panel"
              }
              aria-controls="workspace-layers"
              aria-expanded={!layersCollapsed}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-base-content/10 bg-base-100 text-base-content/60 transition hover:bg-base-300 hover:text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent lg:flex"
              onClick={() => setLayersCollapsed((collapsed) => !collapsed)}
            >
              {layersCollapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0">
              <p
                className="truncate text-sm font-semibold"
                title={`Layer ${selectedLayerIndex}: ${layerName}`}
              >
                Layer {selectedLayerIndex} · {layerName}
              </p>
              <p className="hidden truncate text-xs text-base-content/55 sm:block">
                Select a key to edit its binding
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <KeymapFileSection
              disabled={fileAction !== "idle"}
              status={fileStatus}
              onExport={exportKeymap}
              onImportFile={(file) => {
                void importFile(file);
              }}
            />
            <select
              aria-label="Keyboard zoom"
              className="h-8 shrink-0 rounded-lg border border-base-content/15 bg-base-100 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              value={keymapScale}
              onChange={(e) => {
                const value = deserializeLayoutZoom(e.target.value);
                setKeymapScale(value);
              }}
            >
              <option value="auto">Auto</option>
              <option value={0.25}>25%</option>
              <option value={0.5}>50%</option>
              <option value={0.75}>75%</option>
              <option value={1}>100%</option>
              <option value={1.25}>125%</option>
              <option value={1.5}>150%</option>
              <option value={2}>200%</option>
            </select>
            <button
              type="button"
              aria-label={
                bindingCollapsed
                  ? "Expand binding inspector"
                  : "Collapse binding inspector"
              }
              title={
                bindingCollapsed
                  ? "Expand binding inspector"
                  : "Collapse binding inspector"
              }
              aria-controls="workspace-binding"
              aria-expanded={!bindingCollapsed}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-base-content/10 bg-base-100 text-base-content/60 transition hover:bg-base-300 hover:text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent lg:flex"
              onClick={() => setBindingCollapsed((collapsed) => !collapsed)}
            >
              {bindingCollapsed ? (
                <PanelBottomOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelBottomClose className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        {/* This element must stay the direct parent of PhysicalLayout for Auto scaling. */}
        <div
          data-keyboard-viewport
          className="flex min-h-0 min-w-0 flex-1 items-start justify-center overflow-auto p-3 sm:p-4"
        >
          <KeymapComp
            keymap={keymap}
            layout={selectedLayout}
            behaviors={behaviors}
            scale={keymapScale}
            selectedLayerIndex={selectedLayerIndex}
            selectedKeyPosition={selectedKeyPosition}
            onKeyPositionClicked={setSelectedKeyPosition}
          />
        </div>
        {selectedBinding && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center bg-gradient-to-t from-base-300 via-base-300/85 to-transparent px-3 pb-3 pt-10 lg:hidden">
            <button
              type="button"
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-primary/30 bg-primary px-3 py-2.5 text-left text-primary-content shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              onClick={() => setActiveTab("binding")}
            >
              <MousePointerClick className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs opacity-80">
                  Key {(selectedKeyPosition ?? 0) + 1} ·{" "}
                  {selectedSummary?.title ?? "Selected key"}
                </span>
                <span className="block truncate text-sm font-semibold">
                  {selectedSummary?.detail ?? "Edit binding"}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      <aside
        id="workspace-binding"
        aria-label="Binding inspector"
        className={`${paneVisibility("binding", bindingCollapsed)} min-h-0 min-w-0 flex-col border-base-content/10 bg-base-200 lg:border-t ${centerColumn} lg:row-start-2`}
      >
        <BindingInspector
          layerIndex={selectedLayerIndex}
          layerName={layerName}
          keyPosition={selectedKeyPosition}
          binding={selectedBinding}
          behaviors={behaviors}
          layers={layerInfos}
          pickerVersion={pickerVersion}
          onBindingChanged={doUpdateBinding}
          onClearSelection={() => setSelectedKeyPosition(undefined)}
        />
      </aside>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Load keymap from file?"
        description={
          pendingImport ? (
            <div className="space-y-2">
              <p>
                <span className="font-medium break-all">
                  {pendingImport.fileName}
                </span>{" "}
                will replace the current keymap with{" "}
                {pendingImport.plan.layers.length} layer
                {pendingImport.plan.layers.length === 1 ? "" : "s"} for{" "}
                {pendingImport.plan.layoutName}.
              </p>
              {(pendingImport.plan.layersToAdd > 0 ||
                pendingImport.plan.layersToRemove > 0) && (
                <p>
                  {pendingImport.plan.layersToAdd > 0 &&
                    `${pendingImport.plan.layersToAdd} layer${
                      pendingImport.plan.layersToAdd === 1 ? "" : "s"
                    } will be added.`}
                  {pendingImport.plan.layersToAdd > 0 &&
                    pendingImport.plan.layersToRemove > 0 &&
                    " "}
                  {pendingImport.plan.layersToRemove > 0 &&
                    `${pendingImport.plan.layersToRemove} layer${
                      pendingImport.plan.layersToRemove === 1 ? "" : "s"
                    } at the end will be removed.`}
                </p>
              )}
              <p>
                Loaded bindings apply to the keyboard immediately but stay
                unsaved. Press Save to keep them. You can Undo this import.
              </p>
            </div>
          ) : null
        }
        confirmLabel="Load keymap"
        tone="primary"
        busy={fileAction === "importing"}
        onConfirm={() => {
          if (!pendingImport) return;
          const { plan } = pendingImport;
          setPendingImport(null);
          return loadPendingKeymap(plan);
        }}
        onCancel={() => {
          setPendingImport(null);
          setFileStatus({ tone: "neutral", text: "Load cancelled." });
        }}
      />
    </div>
  );
}
