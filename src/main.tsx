import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { THEME_STORAGE_KEY } from "./theme/themes";

// Apply the saved theme before first paint to avoid a flash of the default.
try {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme) {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch {
  // Storage unavailable; fall back to the default theme.
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
