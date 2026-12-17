import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#000000",
        mist: "#161616",
        line: "#262626",
        ink: { DEFAULT: "#FFFFFF", soft: "#A3A3A3", faint: "#6E6E6E" },
        card: "#101010",
        lime: "#CCFF00",
        engrave: { DEFAULT: "#CCFF00", deep: "#B8E600", tint: "#1C2400" },
        arb: "#28A0F0",
        warn: "#FF8A3D",
      },
      fontFamily: {
        display: ['"Inter Tight Variable"', "system-ui", "sans-serif"],
        sans: ['"Inter Tight Variable"', "system-ui", "sans-serif"],
      },
      maxWidth: { page: "1180px" },
    },
  },
  plugins: [],
};
export default config;
