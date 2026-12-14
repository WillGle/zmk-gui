import {
  Button,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
} from "react-aria-components";
import type { RequestResponse } from "@zmkfirmware/zmk-studio-ts-client";
import { useConnectedDeviceData } from "./rpc/useConnectedDeviceData";
import { useSub } from "./usePubSub";
import {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { LockStateContext } from "./rpc/LockStateContext";
import { LockState } from "@zmkfirmware/zmk-studio-ts-client/core";
import { ConnectionContext } from "./rpc/ConnectionContext";
import {
  ChevronDown,
  Keyboard,
  Redo2,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";
import { Tooltip } from "./misc/Tooltip";
import { ConfirmDialog } from "./misc/ConfirmDialog";
import { ThemePicker } from "./theme/ThemePicker";

export interface AppHeaderProps {
  connectedDeviceLabel?: string;
  busy?: boolean;
  onSave?: () => void | Promise<void>;
  onDiscard?: () => void | Promise<void>;
  onUndo?: () => Promise<void>;
  onRedo?: () => Promise<void>;
  onResetSettings?: () => void | Promise<void>;
  onDisconnect?: () => void | Promise<void>;
  onShowAbout?: () => void;
  onShowLicenseNotice?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

const unsavedRequest = { keymap: { checkUnsavedChanges: true } };
const unsavedFromResponse = (response: RequestResponse) =>
  response.keymap?.checkUnsavedChanges;

const iconButtonStyles =
  "flex size-8 shrink-0 items-center justify-center rounded-lg enabled:hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select";
};

export const AppHeader = ({
  connectedDeviceLabel,
  busy = false,
  canRedo,
  canUndo,
  onRedo,
  onUndo,
  onSave,
  onDiscard,
  onDisconnect,
  onResetSettings,
  onShowAbout,
  onShowLicenseNotice,
}: AppHeaderProps) => {
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [showSettingsReset, setShowSettingsReset] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);
  const [showDisconnect, setShowDisconnect] = useState(false);

  const lockState = useContext(LockStateContext);
  const connectionState = useContext(ConnectionContext);
  const connectionRef = useRef(connectionState);
  connectionRef.current = connectionState;

  const [unsaved, setUnsaved] = useConnectedDeviceData<boolean>(
    unsavedRequest,
    unsavedFromResponse
  );

  useSub("rpc_notification.keymap.unsavedChangesStatusChanged", (unsaved) =>
    setUnsaved(unsaved)
  );

  useEffect(() => {
    setSaveStatus("idle");
  }, [connectionState, unsaved]);

  const canSave =
    !busy &&
    !!unsaved &&
    !!connectionState.conn &&
    lockState === LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED &&
    saveStatus !== "saving";

  const save = useCallback(async () => {
    if (!onSave || !canSave) return;
    const connection = connectionState;
    setSaveStatus("saving");
    try {
      await onSave();
      if (
        connectionRef.current === connection &&
        !connection.signal?.aborted
      ) {
        setSaveStatus("saved");
      }
    } catch (error) {
      console.error("Failed to save changes", error);
      if (
        connectionRef.current === connection &&
        !connection.signal?.aborted
      ) {
        setSaveStatus("error");
      }
    }
  }, [canSave, connectionState, onSave]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || (!event.metaKey && !event.ctrlKey)) return;
      if (event.altKey) return;
      if (document.querySelector("dialog[open]")) return;

      const key = event.key.toLowerCase();

      if (key === "s") {
        // Keep the browser's "Save page" dialog out of the editor.
        event.preventDefault();
        void save();
        return;
      }

      const editable = isEditableTarget(event.target);
      if (key === "z" && !event.shiftKey) {
        if (editable || !canUndo || busy) return;
        event.preventDefault();
        void onUndo?.();
        return;
      }

      const redo =
        (key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey);
      if (redo) {
        if (editable || !canRedo || busy) return;
        event.preventDefault();
        void onRedo?.();
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [busy, canRedo, canUndo, onRedo, onUndo, save]);

  const requestDiscard = () => setShowDiscard(true);

  const requestDisconnect = () => {
    if (unsaved) {
      setShowDisconnect(true);
    } else {
      void onDisconnect?.();
    }
  };

  const statusText = !connectionState.conn
    ? "Disconnected"
    : saveStatus === "saving"
      ? "Saving…"
      : saveStatus === "error"
        ? "Save failed. Try again."
        : unsaved
          ? "Unsaved changes"
          : saveStatus === "saved"
            ? "Saved successfully"
            : unsaved === false
              ? "All changes saved"
              : "Reading save status…";

  const statusTone =
    saveStatus === "error"
      ? "text-red-600 dark:text-red-400"
      : unsaved
        ? "text-amber-600 dark:text-amber-400"
        : "text-base-content/60";

  return (
    <header className="grid h-[5.5rem] shrink-0 grid-cols-[minmax(0,1fr)_auto] grid-rows-[2.75rem_2.75rem] items-center gap-x-2 border-b border-base-content/10 bg-base-100 px-2 sm:px-3 lg:flex lg:h-10 lg:gap-3 lg:px-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <img
          src="/zmk.svg"
          alt=""
          className="size-8 shrink-0 rounded-lg"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-4">ZMK Studio</p>
          <p className="hidden truncate text-xs leading-4 text-base-content/55 sm:block">
            Keymap Editor
          </p>
        </div>
      </div>

      <ThemePicker className="hidden lg:block" />

      <span
        aria-hidden="true"
        className="hidden h-6 w-px shrink-0 bg-base-content/15 lg:block"
      />
      <a
        href="#/keytest"
        title="Open keyboard test page"
        aria-label="Open keytest page"
        className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 text-sm font-semibold text-primary shadow-sm transition hover:bg-primary hover:text-primary-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent lg:inline-flex"
      >
        <Keyboard className="size-4" aria-hidden="true" />
        Keytest
      </a>

      <MenuTrigger>
        <Button
          className="flex min-w-0 max-w-[11rem] items-center gap-1.5 rounded-lg border border-base-content/10 bg-base-200 px-2.5 py-1.5 text-sm transition hover:bg-base-300 rac-disabled:opacity-50 rac-focus-visible:outline rac-focus-visible:outline-2 rac-focus-visible:outline-accent"
          isDisabled={!connectedDeviceLabel}
        >
          <Keyboard
            className="size-4 shrink-0 text-base-content/60"
            aria-hidden="true"
          />
          <span className="min-w-0 truncate">
            {connectedDeviceLabel ?? "No device"}
          </span>
          <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
        </Button>
        <Popover>
          <Menu className="min-w-48 rounded-xl border border-base-content/10 bg-base-100 p-1 text-sm shadow-xl">
            <MenuItem
              className="cursor-pointer rounded-lg px-3 py-2 outline-none rac-focus:bg-base-200"
              onAction={requestDisconnect}
            >
              Disconnect
            </MenuItem>
            <MenuItem
              className="cursor-pointer rounded-lg px-3 py-2 outline-none rac-focus:bg-base-200 rac-disabled:cursor-not-allowed rac-disabled:opacity-50"
              isDisabled={
                busy ||
                lockState !== LockState.ZMK_STUDIO_CORE_LOCK_STATE_UNLOCKED
              }
              onAction={() => setShowSettingsReset(true)}
            >
              Restore Stock Settings
            </MenuItem>
            <MenuItem
              className="cursor-pointer rounded-lg px-3 py-2 outline-none rac-focus:bg-base-200"
              onAction={() => onShowAbout?.()}
            >
              About ZMK Studio
            </MenuItem>
            <MenuItem
              className="cursor-pointer rounded-lg px-3 py-2 outline-none rac-focus:bg-base-200"
              onAction={() => onShowLicenseNotice?.()}
            >
              License NOTICE
            </MenuItem>
          </Menu>
        </Popover>
      </MenuTrigger>

      <div className="col-span-2 flex h-11 min-w-0 items-center justify-end gap-1.5 sm:gap-2 lg:col-auto lg:h-full lg:flex-1">
        <span
          role="status"
          aria-live="polite"
          title={statusText}
          className="flex h-9 w-24 shrink-0 items-center justify-end text-right sm:w-32 lg:w-36"
        >
          <span
            className={`line-clamp-2 text-xs leading-4 lg:text-sm lg:leading-[1.125rem] ${statusTone}`}
          >
            {statusText}
          </span>
        </span>

        {onUndo && (
          <Tooltip label="Undo (Ctrl/⌘ Z)">
            <Button
              aria-label="Undo"
              className={iconButtonStyles}
              isDisabled={!canUndo}
              onPress={onUndo}
            >
              <Undo2 className="size-4" aria-hidden="true" />
            </Button>
          </Tooltip>
        )}

        {onRedo && (
          <Tooltip label="Redo (Ctrl/⌘ Shift Z)">
            <Button
              aria-label="Redo"
              className={iconButtonStyles}
              isDisabled={!canRedo}
              onPress={onRedo}
            >
              <Redo2 className="size-4" aria-hidden="true" />
            </Button>
          </Tooltip>
        )}

        <Tooltip label="Discard unsaved changes">
          <Button
            aria-label="Discard unsaved changes"
            className={iconButtonStyles}
            isDisabled={busy || !unsaved}
            onPress={requestDiscard}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </Tooltip>

        <Tooltip label="Save (Ctrl/⌘ S)">
          <Button
            className="flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-content transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:px-3"
            isDisabled={!canSave}
            onPress={save}
          >
            <Save className="size-4" aria-hidden="true" />
            <span>{saveStatus === "saving" ? "Saving…" : "Save"}</span>
          </Button>
        </Tooltip>
      </div>

      <ConfirmDialog
        open={showDiscard}
        title="Discard unsaved changes?"
        description="This restores the last saved keymap from the device. Any changes made since the last Save will be lost."
        confirmLabel="Discard changes"
        tone="danger"
        busy={busy}
        onConfirm={() => {
          setShowDiscard(false);
          return onDiscard?.();
        }}
        onCancel={() => setShowDiscard(false)}
      />

      <ConfirmDialog
        open={showSettingsReset}
        title="Restore stock settings?"
        description="This removes customizations previously made in ZMK Studio and restores the stock keymap. This cannot be undone from the editor."
        confirmLabel="Restore stock settings"
        tone="danger"
        busy={busy}
        onConfirm={() => {
          setShowSettingsReset(false);
          return onResetSettings?.();
        }}
        onCancel={() => setShowSettingsReset(false)}
      />

      <ConfirmDialog
        open={showDisconnect}
        title="Disconnect with unsaved changes?"
        description="Changes that have not been saved to the device will be lost when you disconnect."
        confirmLabel="Disconnect"
        tone="danger"
        busy={busy}
        onConfirm={() => {
          setShowDisconnect(false);
          return onDisconnect?.();
        }}
        onCancel={() => setShowDisconnect(false)}
      />
    </header>
  );
};
