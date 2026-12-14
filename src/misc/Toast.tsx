import { AlertTriangle, X } from "lucide-react";

export interface ErrorToastProps {
  message?: string;
  onDismiss?: () => void;
}

export const ErrorToast = ({ message, onDismiss }: ErrorToastProps) => {
  if (!message) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-12 z-50 flex justify-center px-3 sm:justify-end sm:px-4">
      <div
        key={message}
        role="alert"
        className="animate-toast-in pointer-events-auto flex max-h-[30vh] w-full max-w-md items-start gap-3 overflow-auto rounded-xl border border-red-500/30 bg-base-100 px-4 py-3 text-sm shadow-xl"
      >
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-red-500"
          aria-hidden="true"
        />
        <p className="min-w-0 flex-1 leading-5 [overflow-wrap:anywhere]">
          {message}
        </p>
        {onDismiss && (
          <button
            type="button"
            aria-label="Dismiss error"
            className="rounded p-0.5 text-base-content/60 hover:bg-base-200 hover:text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            onClick={onDismiss}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
