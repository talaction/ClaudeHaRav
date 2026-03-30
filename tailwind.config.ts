import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        page: {
          DEFAULT: "#faf6ed",
          inner: "#fefcf6",
          warm: "#f5eed9",
        },
        sepia: {
          DEFAULT: "#2a1a08",
          light: "#4a3520",
          muted: "#8a7a60",
          faint: "#b5a888",
        },
        gold: {
          DEFAULT: "#b8962e",
          light: "#d4b348",
          dark: "#8a6e20",
          pale: "#c9b98a",
        },
        frame: {
          DEFAULT: "#c9b98a",
          light: "#e2d8bf",
          faint: "#ede7d5",
        },
      },
      fontFamily: {
        frank: ["var(--font-frank)", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
