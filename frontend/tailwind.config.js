/** @type {import('tailwindcss').Config} */
import colors from "tailwindcss/colors";

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "var(--cs-bg)",
        surface: "var(--cs-surface)",
        "surface-raised": "var(--cs-surface-raised)",
        text: "var(--cs-text)",
        muted: "var(--cs-muted)",
        border: "var(--cs-border)",
        accent: "rgb(var(--cs-accent-rgb) / <alpha-value>)",
        violet: {
          ...colors.violet,
          DEFAULT: "rgb(var(--cs-violet-rgb) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: ["var(--cs-font-ui)"],
        serif: ["var(--cs-font-ui)"],
        sans: ["var(--cs-font-ui)"],
        mono: ["var(--cs-font-mono)"],
      },
    },
  },
  plugins: [],
};
