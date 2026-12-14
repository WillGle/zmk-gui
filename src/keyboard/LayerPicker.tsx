import { GripVertical, Minus, Pencil, Plus } from "lucide-react";
import { useCallback, useId, useMemo, useState } from "react";
import {
  DropIndicator,
  ListBox,
  ListBoxItem,
  Selection,
  useDragAndDrop,
} from "react-aria-components";
import { useModalRef } from "../misc/useModalRef";
import { GenericModal } from "../GenericModal";

interface Layer {
  id: number;
  name?: string;
}

export type LayerClickCallback = (index: number) => void;
export type LayerMovedCallback = (index: number, destination: number) => void;

interface LayerPickerProps {
  layers: Array<Layer>;
  selectedLayerIndex: number;
  canAdd?: boolean;
  canRemove?: boolean;

  onLayerClicked?: LayerClickCallback;
  onLayerMoved?: LayerMovedCallback;
  onAddClicked?: () => void | Promise<void>;
  onRemoveClicked?: () => void | Promise<void>;
  onLayerNameChanged?: (
    id: number,
    oldName: string,
    newName: string
  ) => void | Promise<void>;
}

interface EditLabelData {
  id: number;
  name: string;
}

const EditLabelModal = ({
  open,
  onClose,
  editLabelData,
  handleSaveNewLabel,
}: {
  open: boolean;
  onClose: () => void;
  editLabelData: EditLabelData;
  handleSaveNewLabel: (
    id: number,
    oldName: string,
    newName: string | null
  ) => void;
}) => {
  const ref = useModalRef(open);
  const inputId = useId();
  const [newLabelName, setNewLabelName] = useState(editLabelData.name);

  const handleSave = () => {
    handleSaveNewLabel(editLabelData.id, editLabelData.name, newLabelName);
    onClose();
  };

  return (
    <GenericModal
      ref={ref}
      onClose={onClose}
      className="w-[min(92vw,24rem)]"
    >
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Rename layer</h2>
          <p className="mt-1 text-sm text-base-content/65">
            Give this layer a name that describes its keys.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-sm font-medium">
            Layer name
          </label>
          <input
            id={inputId}
            className="h-10 w-full rounded-lg border border-base-content/20 bg-base-100 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            type="text"
            defaultValue={editLabelData.name}
            autoFocus
            onChange={(e) => setNewLabelName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSave();
              }
            }}
          />
        </div>
        <div className="mt-1 flex justify-end gap-2">
          <button
            className="rounded-lg bg-base-200 px-3 py-2 text-sm hover:bg-base-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-content hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            type="button"
            onClick={handleSave}
          >
            Save name
          </button>
        </div>
      </div>
    </GenericModal>
  );
};

const actionButtonStyles =
  "flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-base-content/15 bg-base-100 px-2 py-2 text-xs font-medium transition enabled:hover:border-primary enabled:hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

export const LayerPicker = ({
  layers,
  selectedLayerIndex,
  canAdd,
  canRemove,
  onLayerClicked,
  onLayerMoved,
  onAddClicked,
  onRemoveClicked,
  onLayerNameChanged,
}: LayerPickerProps) => {
  const [editLabelData, setEditLabelData] = useState<EditLabelData | null>(
    null
  );

  const layer_items = useMemo(() => {
    return layers.map((l, i) => ({
      name: l.name || i.toLocaleString(),
      id: l.id,
      index: i,
      selected: i === selectedLayerIndex,
    }));
  }, [layers, selectedLayerIndex]);

  const selectionChanged = useCallback(
    (s: Selection) => {
      if (s === "all") {
        return;
      }

      const index = layer_items.findIndex((l) => s.has(l.id));
      if (index >= 0) onLayerClicked?.(index);
    },
    [onLayerClicked, layer_items]
  );

  const { dragAndDropHooks } = useDragAndDrop({
    renderDropIndicator(target) {
      return (
        <DropIndicator
          target={target}
          className={
            "data-[drop-target]:outline data-[drop-target]:outline-2 data-[drop-target]:outline-accent"
          }
        />
      );
    },
    getItems: (keys) =>
      [...keys].map((key) => ({ "text/plain": key.toLocaleString() })),
    onReorder(e) {
      const startIndex = layer_items.findIndex((l) => e.keys.has(l.id));
      const targetIndex = layer_items.findIndex((l) => l.id === e.target.key);
      if (startIndex < 0 || targetIndex < 0) return;

      // Drop positions refer to the list before the source layer is removed.
      let endIndex =
        targetIndex + (e.target.dropPosition === "after" ? 1 : 0);
      if (startIndex < endIndex) endIndex -= 1;
      if (startIndex !== endIndex) onLayerMoved?.(startIndex, endIndex);
    },
  });

  const handleSaveNewLabel = useCallback(
    (id: number, oldName: string, newName: string | null) => {
      if (newName !== null) {
        onLayerNameChanged?.(id, oldName, newName);
      }
    },
    [onLayerNameChanged]
  );

  const selectedLayer = layer_items[selectedLayerIndex];

  return (
    <div className="flex min-h-40 flex-1 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
            Layers
          </h3>
          <p className="truncate text-xs text-base-content/50">
            {layer_items.length} layer{layer_items.length === 1 ? "" : "s"}
          </p>
        </div>
        {onAddClicked && (
          <button
            type="button"
            aria-label="Add layer"
            title="Add layer"
            disabled={!canAdd}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-base-content/15 bg-base-100 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            onClick={onAddClicked}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <ListBox
        aria-label="Keymap Layer"
        selectionMode="single"
        items={layer_items}
        disallowEmptySelection={true}
        selectedKeys={selectedLayer ? [selectedLayer.id] : []}
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5"
        onSelectionChange={selectionChanged}
        dragAndDropHooks={dragAndDropHooks}
      >
        {(layer_item) => (
          <ListBoxItem
            textValue={layer_item.name}
            className={({ isSelected }) =>
              `group flex min-h-10 min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 outline-none transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                isSelected
                  ? "border-primary bg-primary text-primary-content"
                  : "border-transparent hover:bg-base-300"
              }`
            }
          >
            {({ isSelected }) => (
              <>
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                    isSelected
                      ? "bg-primary-content/20 text-primary-content"
                      : "bg-base-100/70 text-base-content/70"
                  }`}
                >
                  {layer_item.index}
                </span>
                <span
                  className="min-w-0 flex-1 truncate text-sm"
                  title={layer_item.name}
                >
                  {layer_item.name}
                </span>
                {onLayerMoved && (
                  <GripVertical
                    className="size-3.5 shrink-0 opacity-40"
                    aria-hidden="true"
                  />
                )}
              </>
            )}
          </ListBoxItem>
        )}
      </ListBox>

      {(onLayerNameChanged || onRemoveClicked) && (
        <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-base-content/10 pt-2">
          {onLayerNameChanged && (
            <button
              type="button"
              className={actionButtonStyles}
              disabled={!selectedLayer}
              aria-label={
                selectedLayer
                  ? `Rename layer ${selectedLayer.name}`
                  : "Rename layer"
              }
              onClick={() => selectedLayer && setEditLabelData(selectedLayer)}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Rename
            </button>
          )}
          {onRemoveClicked && (
            <button
              type="button"
              className={actionButtonStyles}
              aria-label="Remove selected layer"
              disabled={!canRemove}
              onClick={onRemoveClicked}
            >
              <Minus className="size-3.5" aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
      )}

      {onLayerMoved && layer_items.length > 1 && (
        <p className="shrink-0 text-xs leading-5 text-base-content/50">
          Drag a layer to reorder it. Changes apply live.
        </p>
      )}

      {editLabelData !== null && (
        <EditLabelModal
          open={editLabelData !== null}
          onClose={() => setEditLabelData(null)}
          editLabelData={editLabelData}
          handleSaveNewLabel={handleSaveNewLabel}
        />
      )}
    </div>
  );
};
