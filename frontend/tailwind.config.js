/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        graphite: {
          950: "#0F1620",
          900: "#111827",
          850: "#141B24",
          800: "#161D27",
          700: "#1C2533",
        },
        navy: {
          DEFAULT: "#1E3A6E",
          dark: "#162C54",
          light: "#254785",
        },
        gold: {
          DEFAULT: "#F5C542",
          hover: "#EAB308",
        },
        steel: {
          50: "#F8FAFC",
          100: "#F3F5F8",
          200: "#D8E0EA",
          300: "#CBD5E1",
          600: "#475569",
          900: "#111827",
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
