import { useModalRef } from "./useModalRef";

import NOTICE from "../../NOTICE?raw";
import { GenericModal } from "../GenericModal";

export interface LicenseNoticeModalProps {
  open: boolean;
  onClose: () => void;
}

export const LicenseNoticeModal = ({
  open,
  onClose,
}: LicenseNoticeModalProps) => {
  const ref = useModalRef(open, true);

  return (
    <GenericModal
      ref={ref}
      className="w-[min(92vw,56rem)]"
      onClose={onClose}
    >
      {open && (
        <div>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-xl font-semibold">License NOTICE</h2>
              <p className="mt-1 text-sm leading-6 text-base-content/70">
                ZMK Studio is released under the open source Apache 2.0 license. A
                copy of the NOTICE file from the ZMK Studio repository is included
                here:
              </p>
            </div>
            <button
              className="shrink-0 rounded-lg bg-base-200 px-3 py-1.5 text-sm hover:bg-base-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              onClick={onClose}
            >
              Close
            </button>
          </div>
          <pre className="mt-4 max-h-[55vh] overflow-auto rounded-lg border border-base-content/10 bg-base-200 p-4 font-mono text-xs leading-5">
            {NOTICE}
          </pre>
        </div>
      )}
    </GenericModal>
  );
};
