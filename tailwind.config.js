/** @type {import('tailwindcss').Config} */
import trac from "tailwindcss-react-aria-components";
import contQueries from "@tailwindcss/container-queries";

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui"],
        keycap: ["Inter", "system-ui"],
      },
      // Colors resolve through CSS variables (see src/index.css) so the
      // [data-theme] palettes can re-skin the app. The color-mix wrapper
      // keeps Tailwind opacity modifiers (bg-primary/15, ...) working.
      colors: {
        primary:
          "color-mix(in oklab, var(--color-primary) calc(<alpha-value> * 100%), transparent)",
        "primary-content":
          "color-mix(in oklab, var(--color-primary-content) calc(<alpha-value> * 100%), transparent)",
        secondary:
          "color-mix(in oklab, var(--color-secondary) calc(<alpha-value> * 100%), transparent)",
        accent:
          "color-mix(in oklab, var(--color-accent) calc(<alpha-value> * 100%), transparent)",
        "base-content":
          "color-mix(in oklab, var(--color-base-content) calc(<alpha-value> * 100%), transparent)",
        "base-100":
          "color-mix(in oklab, var(--color-base-100) calc(<alpha-value> * 100%), transparent)",
        "base-200":
          "color-mix(in oklab, var(--color-base-200) calc(<alpha-value> * 100%), transparent)",
        "base-300":
          "color-mix(in oklab, var(--color-base-300) calc(<alpha-value> * 100%), transparent)",
      },
    },
  },
  plugins: [contQueries, trac({ prefix: "rac" })],
};
