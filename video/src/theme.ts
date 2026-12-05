// Tokens lifted from the Air Deposits site (web/tailwind.config.ts).
export const C = {
  paper: "#EEF3F6",
  mist: "#DCE7EE",
  line: "#C7D5E0",
  ink: "#0E2A47",
  inkSoft: "#4A6178",
  inkFaint: "#7D90A3",
  engrave: "#13795B",
  engraveDeep: "#0C5A43",
  engraveTint: "#D6ECE4",
  arb: "#28A0F0",
};
export const F = {
  display: '"Bricolage Grotesque Variable", system-ui, sans-serif',
  sans: '"Geist Variable", system-ui, sans-serif',
  retro: '"Bungee", system-ui, sans-serif',
  osd: '"VT323", monospace',
};

// Deterministic pseudo-random (no Math.random in renders).
export const rand = (seed: number) => {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
