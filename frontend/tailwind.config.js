/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#1B365D",
          dark: "#122643",
          light: "#264385",
        },
        steel: {
          50: "#F8FAFC",
          100: "#F4F6F8",
          200: "#E2E8F0",
          300: "#CBD5E1",
          600: "#475569",
          900: "#0F172A",
        },
        safety: {
          DEFAULT: "#D97706",
          hover: "#B45309",
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "Inter", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
