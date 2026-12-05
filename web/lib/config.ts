import { http, createConfig, injected } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { defineChain, type Chain } from "viem";
import deployments from "./deployments.json";

export const robinhoodTestnet = defineChain({
  id: 46630,
  name: "Robinhood Chain Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.testnet.chain.robinhood.com"] } },
  blockExplorers: { default: { name: "Robinhood Explorer", url: "https://explorer.testnet.chain.robinhood.com" } },
  testnet: true,
});

export type Deployment = { usdc: `0x${string}`; vault: `0x${string}`; block: number };
export const DEPLOYMENTS = deployments as unknown as Record<string, Deployment>;

export type NetInfo = {
  chain: Chain;
  label: string;
  logo: string;
  explorer: string;
  faucet: string;
  deployment?: Deployment;
};

export const NETWORKS: NetInfo[] = [
  {
    chain: arbitrumSepolia,
    label: "Arbitrum Sepolia",
    logo: "/brands/arbitrum-mark.png",
    explorer: "https://sepolia.arbiscan.io",
    faucet: "https://www.alchemy.com/faucets/arbitrum-sepolia",
    deployment: DEPLOYMENTS[String(arbitrumSepolia.id)],
  },
  {
    chain: robinhoodTestnet,
    label: "Robinhood Chain",
    logo: "/brands/robinhood-mark.png",
    explorer: "https://explorer.testnet.chain.robinhood.com",
    faucet: "https://faucet.testnet.chain.robinhood.com",
    deployment: DEPLOYMENTS[String(robinhoodTestnet.id)],
  },
];

export const LIVE_NETWORKS = NETWORKS.filter((n) => n.deployment);
export const LIVE = LIVE_NETWORKS.length > 0;
export const TARGET_CHAIN = arbitrumSepolia;
export const netById = (id: number) => NETWORKS.find((n) => n.chain.id === id) ?? NETWORKS[0];

export const wagmiConfig = createConfig({
  chains: [arbitrumSepolia, robinhoodTestnet],
  connectors: [injected()],
  transports: { [arbitrumSepolia.id]: http(), [robinhoodTestnet.id]: http() },
  ssr: true,
});

export const fmtUsd = (n: number, digits = 2) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });

export const interest = (principal: number, apyBps: number, days: number) => (principal * apyBps * days) / (10_000 * 365);
