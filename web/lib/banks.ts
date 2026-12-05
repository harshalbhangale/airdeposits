export type BankMeta = { name: string; short: string; logo?: string; mark?: string; location: string; tint: string };

const BANKS: Record<string, BankMeta> = {
  "FV Bank": { name: "FV Bank", short: "FV", logo: "/banks/fv-bank.png", mark: "/banks/fv-bank-mark.png", location: "San Juan, Puerto Rico", tint: "#0E2A47" },
  "Morgan Stanley": { name: "Morgan Stanley", short: "MS", location: "New York, United States", tint: "#2A4A6B" },
};

export const bankMeta = (name: string): BankMeta =>
  BANKS[name] ?? { name, short: name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(), location: "United States", tint: "#4A6178" };

export const BANK_COLORS = ["#13795B", "#0E2A47", "#28A0F0", "#7D90A3"];
