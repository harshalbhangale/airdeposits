import { http, createConfig, injected } from "wagmi";
import { arbitrumSepolia } from "wagmi/chains";
import { defineChain, type Chain } from "viem";
import deployments from "./deployments.json";
import stellar from "./stellar.json";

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
  kind: "evm" | "stellar";
  chain: Chain;
  label: string;
  logo: string;
  explorer: string;
  faucet: string;
  deployment?: Deployment;
  vaultUrl?: string;
  txUrl: (hash: string) => string;
};

// Stellar has no EVM chain id; this id only keys the network switch.
export const stellarTestnet = defineChain({
  id: 1_480_001,
  name: "Stellar Testnet",
  nativeCurrency: { name: "Lumen", symbol: "XLM", decimals: 7 },
  rpcUrls: { default: { http: [stellar.rpc] } },
  testnet: true,
});
const SX = "https://stellar.expert/explorer/testnet";

const ALL_NETWORKS: NetInfo[] = [
  {
    kind: "stellar",
    chain: stellarTestnet,
    label: "Stellar",
    logo: "/brands/stellar-mark.svg",
    explorer: SX,
    faucet: "https://laboratory.stellar.org/#account-creator?network=test",
    deployment: { usdc: stellar.usdc as `0x${string}`, vault: stellar.vault as `0x${string}`, block: 0 },
    vaultUrl: `${SX}/contract/${stellar.vault}`,
    txUrl: (h) => `${SX}/tx/${h}`,
  },
  {
    kind: "evm",
    chain: arbitrumSepolia,
    label: "Arbitrum Sepolia",
    logo: "/brands/arbitrum-mark.png",
    explorer: "https://sepolia.arbiscan.io",
    faucet: "https://www.alchemy.com/faucets/arbitrum-sepolia",
    deployment: DEPLOYMENTS[String(arbitrumSepolia.id)],
    vaultUrl: `https://sepolia.arbiscan.io/address/${DEPLOYMENTS[String(arbitrumSepolia.id)]?.vault}`,
    txUrl: (h) => `https://sepolia.arbiscan.io/tx/${h}`,
  },
  {
    kind: "evm",
    chain: robinhoodTestnet,
    label: "Robinhood Chain",
    logo: "/brands/robinhood-mark.png",
    explorer: "https://explorer.testnet.chain.robinhood.com",
    faucet: "https://faucet.testnet.chain.robinhood.com",
    deployment: DEPLOYMENTS[String(robinhoodTestnet.id)],
    vaultUrl: `https://explorer.testnet.chain.robinhood.com/address/${DEPLOYMENTS[String(robinhoodTestnet.id)]?.vault}`,
    txUrl: (h) => `https://explorer.testnet.chain.robinhood.com/tx/${h}`,
  },
];

// Air Deposits runs on Stellar. The EVM testnet deployments are kept above for reference only.
export const NETWORKS: NetInfo[] = ALL_NETWORKS.filter((n) => n.kind === "stellar");
export const EVM_NETWORKS: NetInfo[] = ALL_NETWORKS.filter((n) => n.kind === "evm");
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
