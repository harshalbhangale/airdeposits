import { http, createConfig, injected } from "wagmi";
import { arbitrum, arbitrumSepolia } from "wagmi/chains";

export const wagmiConfig = createConfig({
  chains: [arbitrumSepolia, arbitrum],
  connectors: [injected()],
  transports: { [arbitrumSepolia.id]: http(), [arbitrum.id]: http() },
  ssr: true,
});

export const VAULT_ADDRESS = (process.env.NEXT_PUBLIC_VAULT_ADDRESS || "") as `0x${string}` | "";
export const USDC_ADDRESS = (process.env.NEXT_PUBLIC_USDC_ADDRESS || "") as `0x${string}` | "";
export const LIVE = Boolean(VAULT_ADDRESS && USDC_ADDRESS);
export const TARGET_CHAIN = arbitrumSepolia;

export const fmtUsd = (n: number, digits = 2) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });

export const interest = (principal: number, apyBps: number, days: number) => (principal * apyBps * days) / (10_000 * 365);
