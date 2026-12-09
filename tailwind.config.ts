import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#241B3A",
        muted: "#6B6480",
        line: "#E9E3F2",
        surface: "#FDFAF4",
        brand: {
          50: "#F4F1FE",
          100: "#EAE4FD",
          200: "#D6CAFB",
          300: "#B7A3F6",
          400: "#9575EE",
          500: "#7A55E2",
          600: "#5F3ACB",
          700: "#4C2DA6",
          800: "#3C2480",
          900: "#2C1A5E",
        },
        mint: {
          50: "#ECFBF8",
          100: "#D3F5EF",
          200: "#A7EAE0",
          300: "#6FD8CB",
          400: "#3FBFB1",
          500: "#26A396",
          600: "#1B837A",
          700: "#166861",
        },
        sun: { 100: "#FFF4CC", 300: "#FFDE7A", 500: "#F7C948" },
        leaf: { 100: "#DFF6E4", 400: "#5CC77E", 600: "#2F9A54" },
        rose: { 100: "#FFE6EC", 400: "#F27C99", 600: "#C74C6C" },
      },
      fontFamily: {
        sans: ["var(--font-cairo)", "Segoe UI", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 40px -28px rgba(44, 26, 94, 0.45)",
        lift: "0 24px 50px -30px rgba(44, 26, 94, 0.55)",
      },
      borderRadius: { "4xl": "2rem" },
      keyframes: {
        "fade-up": { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        pop: { "0%": { transform: "scale(.96)" }, "60%": { transform: "scale(1.02)" }, "100%": { transform: "scale(1)" } },
      },
      animation: {
        "fade-up": "fade-up .35s ease-out both",
        pop: "pop .3s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
