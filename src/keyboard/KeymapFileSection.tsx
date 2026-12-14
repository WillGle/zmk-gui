import { useRef } from "react";
import { Download, Upload } from "lucide-react";

export interface KeymapFileStatus {
  tone: "neutral" | "success" | "error";
  text: string;
}

export interface KeymapFileSectionProps {
  disabled?: boolean;
  status: KeymapFileStatus;
  onExport: () => void;
  onImportFile: (file: File) => void;
}

const actionButtonStyles =
  "flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-base-content/15 bg-base-100 px-2 py-2 text-xs font-medium transition enabled:hover:border-primary enabled:hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

const toneStyles: Record<KeymapFileStatus["tone"], string> = {
  neutral: "text-base-content/55",
  success: "text-emerald-700 dark:text-emerald-400",
  error: "text-red-600 dark:text-red-400",
};

export const KeymapFileSection = ({
  disabled = false,
  status,
  onExport,
  onImportFile,
}: KeymapFileSectionProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="shrink-0 space-y-2 rounded-xl border border-base-content/10 bg-base-100 p-3 shadow-sm">
      <div className="min-w-0">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
          Save + Load
        </h3>
        <p className="truncate text-xs text-base-content/50">
          Back up or restore this keymap as JSON.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={actionButtonStyles}
          disabled={disabled}
          title="Download this keymap as a JSON file"
          onClick={onExport}
        >
          <Download className="size-3.5 shrink-0" aria-hidden="true" />
          Save file
        </button>
        <button
          type="button"
          className={actionButtonStyles}
          disabled={disabled}
          title="Load a keymap from a JSON file"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="size-3.5 shrink-0" aria-hidden="true" />
          Load file
        </button>
      </div>

      <p
        role="status"
        aria-live="polite"
        title={status.text || undefined}
        className={`h-4 truncate text-xs leading-4 ${toneStyles[status.tone]}`}
      >
        {status.text || "\u00A0"}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="application/json,.json"
        aria-label="Load keymap file"
        tabIndex={-1}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onImportFile(file);
        }}
      />
    </div>
  );
};
