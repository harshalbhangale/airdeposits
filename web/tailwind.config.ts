import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#EEF3F6",
        mist: "#DCE7EE",
        line: "#C7D5E0",
        ink: { DEFAULT: "#0E2A47", soft: "#4A6178", faint: "#7D90A3" },
        engrave: { DEFAULT: "#13795B", deep: "#0C5A43", tint: "#D6ECE4" },
        arb: "#28A0F0",
        warn: "#B4541A",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
        sans: ['"Geist Variable"', "system-ui", "sans-serif"],
      },
      maxWidth: { page: "1180px" },
    },
  },
  plugins: [],
};
export default config;
