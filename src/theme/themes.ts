export const THEME_STORAGE_KEY = "zmk-gui-theme";

export const THEME_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "nord", label: "Nord" },
  { value: "solarized", label: "Solarized Light" },
  { value: "gruvbox", label: "Gruvbox Dark" },
  { value: "dracula", label: "Dracula" },
  { value: "catppuccin", label: "Catppuccin" },
];

export const applyTheme = (value: string) => {
  if (value) {
    document.documentElement.dataset.theme = value;
  } else {
    delete document.documentElement.dataset.theme;
  }
  try {
    if (value) {
      localStorage.setItem(THEME_STORAGE_KEY, value);
    } else {
      localStorage.removeItem(THEME_STORAGE_KEY);
    }
  } catch {
    // Persistence is best-effort (e.g. storage unavailable).
  }
};
