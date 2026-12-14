export interface AppFooterProps {
  onShowAbout: () => void;
  onShowLicenseNotice: () => void;
}

export const AppFooter = ({
  onShowAbout,
  onShowLicenseNotice,
}: AppFooterProps) => {
  return (
    <footer className="flex h-8 shrink-0 items-center justify-center gap-2 border-t border-base-content/10 bg-base-200 px-3 text-xs text-base-content/60">
      <span className="hidden sm:inline">&copy; 2026 The ZMK Contributors</span>
      <span className="hidden sm:inline" aria-hidden="true">
        ·
      </span>
      <button
        type="button"
        className="rounded px-1 py-0.5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        onClick={onShowAbout}
      >
        About ZMK Studio
      </button>
      <span aria-hidden="true">·</span>
      <button
        type="button"
        className="rounded px-1 py-0.5 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        onClick={onShowLicenseNotice}
      >
        License NOTICE
      </button>
    </footer>
  );
};
