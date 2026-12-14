import { useEffect, useState } from "react";
import { Button } from "react-aria-components";
import { GenericModal } from "../GenericModal";
import { useModalRef } from "./useModalRef";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "primary" | "danger";
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

const confirmButtonStyles = {
  default: "bg-base-200 hover:bg-base-300 text-base-content",
  primary: "bg-primary text-primary-content hover:opacity-90",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

export const ConfirmDialog = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  const ref = useModalRef(open);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!open) setWorking(false);
  }, [open]);

  const cancel = () => {
    if (!working && !busy) onCancel();
  };

  const confirm = async () => {
    setWorking(true);
    try {
      await onConfirm();
    } finally {
      setWorking(false);
    }
  };

  const isBusy = working || busy;

  return (
    <GenericModal ref={ref} onClose={cancel} className="w-[min(92vw,28rem)]">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && (
          <div className="text-sm leading-6 text-base-content/75">
            {description}
          </div>
        )}
        <div className="mt-2 flex justify-end gap-2">
          <Button
            className="rounded-lg bg-base-200 px-3 py-2 text-sm hover:bg-base-300 disabled:opacity-50"
            isDisabled={isBusy}
            onPress={cancel}
          >
            {cancelLabel}
          </Button>
          <Button
            className={`rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ${confirmButtonStyles[tone]}`}
            isDisabled={isBusy}
            onPress={confirm}
          >
            {working ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </GenericModal>
  );
};
