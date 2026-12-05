"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import { formatUnits, parseUnits } from "viem";
import { vaultAbi, usdcAbi } from "./abi";
import { LIVE, USDC_ADDRESS, VAULT_ADDRESS, TARGET_CHAIN } from "./config";

export type Product = { id: number; bank: string; apyBps: number; termDays: number; minAmount: number; active: boolean };
export type Position = {
  id: number;
  productId: number;
  bank: string;
  principal: number;
  apyBps: number;
  start: number; // unix seconds
  maturity: number; // unix seconds
};

export type Activity = { id: number; kind: "faucet" | "deposit" | "redeem" | "break"; bank?: string; amount: number; at: number };

export type Vault = {
  activity: Activity[];
  mode: "live" | "demo";
  ready: boolean;
  products: Product[];
  positions: Position[];
  balance: number;
  busy: string | null;
  error: string | null;
  faucet: () => Promise<void>;
  deposit: (productId: number, amount: number) => Promise<void>;
  redeem: (id: number) => Promise<void>;
  breakEarly: (id: number) => Promise<void>;
  fastForward?: (id: number) => void;
  clearError: () => void;
};

const DEMO_PRODUCTS: Product[] = [
  { id: 0, bank: "Morgan Stanley", apyBps: 480, termDays: 365, minAmount: 10, active: true },
  { id: 1, bank: "FV Bank", apyBps: 510, termDays: 365, minAmount: 10, active: true },
  { id: 2, bank: "Morgan Stanley", apyBps: 455, termDays: 180, minAmount: 10, active: true },
  { id: 3, bank: "FV Bank", apyBps: 420, termDays: 90, minAmount: 10, active: true },
];

const DEMO_KEY = "airdeposits-demo-v1";
type DemoState = { balance: number; positions: Position[]; nextId: number; activity?: Activity[] };

function loadDemo(): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { balance: 0, positions: [], nextId: 1 };
}
function saveDemo(s: DemoState) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(s));
  } catch {}
}

const now = () => Math.floor(Date.now() / 1000);
const interestOf = (p: Position) => (p.principal * p.apyBps * (p.maturity - p.start)) / (10_000 * 365 * 86_400);

function useDemoVault(): Vault {
  const [state, setState] = useState<DemoState>({ balance: 0, positions: [], nextId: 1 });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setState(loadDemo());
    setReady(true);
  }, []);

  const update = (fn: (s: DemoState) => DemoState) =>
    setState((s) => {
      const next = fn(s);
      saveDemo(next);
      return next;
    });

  const wait = (label: string) =>
    new Promise<void>((r) => {
      setBusy(label);
      setTimeout(() => {
        setBusy(null);
        r();
      }, 900);
    });

  const log = (s: DemoState, a: Omit<Activity, "id" | "at">): Activity[] => [
    { ...a, id: (s.activity?.[0]?.id ?? 0) + 1, at: now() },
    ...(s.activity ?? []),
  ].slice(0, 20);

  return {
    mode: "demo",
    activity: state.activity ?? [],
    ready,
    products: DEMO_PRODUCTS,
    positions: state.positions,
    balance: state.balance,
    busy,
    error,
    clearError: () => setError(null),
    faucet: async () => {
      await wait("faucet");
      update((s) => ({ ...s, balance: s.balance + 10_000, activity: log(s, { kind: "faucet", amount: 10_000 }) }));
    },
    deposit: async (productId, amount) => {
      const p = DEMO_PRODUCTS[productId];
      if (amount > state.balance) return setError("Not enough test USDC. Get some from the faucet first.");
      if (amount < p.minAmount) return setError(`The minimum for this deposit is ${p.minAmount} USDC.`);
      await wait("deposit");
      update((s) => ({
        activity: log(s, { kind: "deposit", bank: p.bank, amount }),
        balance: s.balance - amount,
        nextId: s.nextId + 1,
        positions: [
          { id: s.nextId, productId, bank: p.bank, principal: amount, apyBps: p.apyBps, start: now(), maturity: now() + p.termDays * 86_400 },
          ...s.positions,
        ],
      }));
    },
    redeem: async (id) => {
      const pos = state.positions.find((x) => x.id === id);
      if (!pos) return;
      await wait(`redeem-${id}`);
      update((s) => ({ ...s, activity: log(s, { kind: "redeem", bank: pos.bank, amount: pos.principal + interestOf(pos) }), balance: s.balance + pos.principal + interestOf(pos), positions: s.positions.filter((x) => x.id !== id) }));
    },
    breakEarly: async (id) => {
      const pos = state.positions.find((x) => x.id === id);
      if (!pos) return;
      await wait(`break-${id}`);
      update((s) => ({ ...s, activity: log(s, { kind: "break", bank: pos.bank, amount: pos.principal }), balance: s.balance + pos.principal, positions: s.positions.filter((x) => x.id !== id) }));
    },
    fastForward: (id) =>
      update((s) => ({
        ...s,
        positions: s.positions.map((x) => {
          if (x.id !== id) return x;
          const shift = x.maturity - now() + 1;
          return { ...x, start: x.start - shift, maturity: x.maturity - shift };
        }),
      })),
  };
}

function useLiveVault(): Vault {
  const { address } = useAccount();
  const client = usePublicClient({ chainId: TARGET_CHAIN.id });
  const { writeContractAsync } = useWriteContract();
  const [products, setProducts] = useState<Product[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [balance, setBalance] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const vault = VAULT_ADDRESS as `0x${string}`;
  const usdc = USDC_ADDRESS as `0x${string}`;

  const refresh = useCallback(async () => {
    if (!client) return;
    const raw = (await client.readContract({ address: vault, abi: vaultAbi, functionName: "getProducts" })) as unknown as any[];
    const prods: Product[] = raw.map((p, i) => ({
      id: i,
      bank: p.bank,
      apyBps: Number(p.apyBps),
      termDays: Number(p.termDays),
      minAmount: Number(formatUnits(p.minAmount, 6)),
      active: p.active,
    }));
    setProducts(prods);

    if (address) {
      const bal = (await client.readContract({ address: usdc, abi: usdcAbi, functionName: "balanceOf", args: [address] })) as bigint;
      setBalance(Number(formatUnits(bal, 6)));
      const logs = await client.getContractEvents({ address: vault, abi: vaultAbi, eventName: "Deposited", fromBlock: 0n });
      const ids = Array.from(new Set(logs.map((l: any) => Number(l.args.positionId))));
      const mine: Position[] = [];
      for (const id of ids) {
        try {
          const owner = (await client.readContract({ address: vault, abi: vaultAbi, functionName: "ownerOf", args: [BigInt(id)] })) as string;
          if (owner.toLowerCase() !== address.toLowerCase()) continue;
          const p = (await client.readContract({ address: vault, abi: vaultAbi, functionName: "positions", args: [BigInt(id)] })) as unknown as any[];
          const productId = Number(p[4]);
          mine.push({
            id,
            productId,
            bank: prods[productId]?.bank ?? "Partner bank",
            principal: Number(formatUnits(p[0], 6)),
            apyBps: Number(p[1]),
            start: Number(p[2]),
            maturity: Number(p[3]),
          });
        } catch {
          // burned receipts (redeemed or broken) revert on ownerOf
        }
      }
      setPositions(mine.sort((a, b) => b.id - a.id));
    }
    setReady(true);
  }, [client, address, vault, usdc]);

  useEffect(() => {
    refresh().catch((e) => setError(e.shortMessage || e.message));
  }, [refresh]);

  const run = async (label: string, fn: () => Promise<`0x${string}`>) => {
    setBusy(label);
    setError(null);
    try {
      const hash = await fn();
      await client!.waitForTransactionReceipt({ hash });
      await refresh();
    } catch (e: any) {
      setError(e.shortMessage || e.message);
    } finally {
      setBusy(null);
    }
  };

  return {
    mode: "live",
    activity: [],
    ready,
    products,
    positions,
    balance,
    busy,
    error,
    clearError: () => setError(null),
    faucet: () => run("faucet", () => writeContractAsync({ address: usdc, abi: usdcAbi, functionName: "faucet", chainId: TARGET_CHAIN.id })),
    deposit: async (productId, amount) => {
      const value = parseUnits(String(amount), 6);
      const allowance = (await client!.readContract({ address: usdc, abi: usdcAbi, functionName: "allowance", args: [address!, vault] })) as bigint;
      if (allowance < value) {
        await run("approve", () => writeContractAsync({ address: usdc, abi: usdcAbi, functionName: "approve", args: [vault, value], chainId: TARGET_CHAIN.id }));
      }
      await run("deposit", () =>
        writeContractAsync({ address: vault, abi: vaultAbi, functionName: "deposit", args: [BigInt(productId), value], chainId: TARGET_CHAIN.id }),
      );
    },
    redeem: (id) => run(`redeem-${id}`, () => writeContractAsync({ address: vault, abi: vaultAbi, functionName: "redeem", args: [BigInt(id)], chainId: TARGET_CHAIN.id })),
    breakEarly: (id) => run(`break-${id}`, () => writeContractAsync({ address: vault, abi: vaultAbi, functionName: "breakEarly", args: [BigInt(id)], chainId: TARGET_CHAIN.id })),
  };
}

export function useVault(): Vault {
  // LIVE is a build-time constant, so the hook order never changes between renders.
  return LIVE ? useLiveVault() : useDemoVault();
}
