import React from 'react';

export interface GenericModalProps {
  onClose?: () => void;
  className?: string;
  children: React.ReactNode;
}

export const GenericModal = React.forwardRef(({ onClose, children, className }: GenericModalProps, ref: React.Ref<HTMLDialogElement>) => {
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className={`m-auto max-h-[88vh] max-w-[92vw] overflow-auto rounded-2xl border border-base-content/10 bg-base-100 p-5 text-base-content shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm ${className ?? ""}`}
    >
      {children}
    </dialog>
  );
});
