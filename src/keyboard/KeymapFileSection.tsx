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
  "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-base-content/15 bg-base-100 px-2.5 text-sm font-medium transition enabled:hover:border-primary enabled:hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

const toneStyles: Record<KeymapFileStatus["tone"], string> = {
  neutral: "text-base-content/55",
  success: "text-emerald-700 dark:text-emerald-400",
  error: "text-red-600 dark:text-red-400",
};

// Compact Save + Load controls, rendered next to the keyboard zoom in the
// editor header. The status text has a fixed width/height so it never
// resizes the header or the keyboard when it changes.
export const KeymapFileSection = ({
  disabled = false,
  status,
  onExport,
  onImportFile,
}: KeymapFileSectionProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex shrink-0 items-center gap-2">
      <p
        role="status"
        aria-live="polite"
        title={status.text || undefined}
        className={`hidden h-4 w-40 truncate text-right text-xs leading-4 lg:block ${toneStyles[status.tone]}`}
      >
        {status.text || "\u00A0"}
      </p>

      <button
        type="button"
        className={actionButtonStyles}
        disabled={disabled}
        aria-label="Save keymap file"
        title="Save keymap file"
        onClick={onExport}
      >
        <Download className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Save file</span>
      </button>
      <button
        type="button"
        className={actionButtonStyles}
        disabled={disabled}
        aria-label="Load keymap file"
        title="Load keymap file"
        onClick={() => inputRef.current?.click()}
      >
        <Upload className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Load file</span>
      </button>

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
