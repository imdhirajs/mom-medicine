import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Theme-aware text colour (flips between dark and light mode).
        fg: "rgb(var(--fg) / <alpha-value>)",
        // Fixed colours, used on top of gradients in both themes.
        ink: "#0B1014",
        lime: "#C4F23C",
        teal: "#2DD4BF",
        coral: "#FF6B4A",
        amber: "#FFC247",
      },
      fontFamily: {
        sans: ["var(--font-figtree)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "32px",
      },
    },
  },
  plugins: [],
};

export default config;
