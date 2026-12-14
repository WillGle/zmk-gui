import { useState } from "react";

import { applyTheme, THEME_OPTIONS } from "./themes";

export const ThemePicker = ({ className = "" }: { className?: string }) => {
  const [value, setValue] = useState(
    () => document.documentElement.dataset.theme ?? ""
  );

  return (
    <select
      aria-label="Theme"
      title="Theme"
      value={value}
      onChange={(event) => {
        setValue(event.target.value);
        applyTheme(event.target.value);
      }}
      className={`h-8 shrink-0 rounded-lg border border-base-content/15 bg-base-100 px-2 text-sm text-base-content focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${className}`}
    >
      {THEME_OPTIONS.map((option) => (
        <option key={option.value || "auto"} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};
