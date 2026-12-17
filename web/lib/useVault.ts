"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccount, usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { formatUnits, parseUnits, zeroAddress } from "viem";
import { vaultAbi, usdcAbi } from "./abi";
import { LIVE, EVM_NETWORKS, type NetInfo } from "./config";
import { useStellarVault } from "./useStellarVault";

export type Product = { id: number; bank: string; apyBps: number; termDays: number; minAmount: number; active: boolean };
export type Position = {
  id: number;
  productId: number;
  bank: string;
  principal: number;
  apyBps: number;
  start: number; // unix seconds
  maturity: number; // unix seconds
  closed?: boolean;
  tx?: string;
};

export type Activity = { id: number; kind: "faucet" | "deposit" | "redeem" | "break"; bank?: string; amount: number; at: number; tx?: string };

export type Vault = {
  activity: Activity[];
  mode: "live" | "demo";
  net: NetInfo;
  ready: boolean;
  products: Product[];
  positions: Position[];
  /** every CD this wallet has opened, including closed ones */
  history?: Position[];
  address?: string | null;
  balance: number;
  busy: string | null;
  error: string | null;
  faucet: () => Promise<boolean | void>;
  deposit: (productId: number, amount: number) => Promise<boolean | void>;
  redeem: (id: number) => Promise<boolean | void>;
  breakEarly: (id: number) => Promise<boolean | void>;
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

function useDemoVault(net: NetInfo): Vault {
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
    net,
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
      if (amount > state.balance) { setError("Not enough test USDC. Get some from the faucet first."); return false; }
      if (amount < p.minAmount) { setError(`The minimum for this deposit is ${p.minAmount} USDC.`); return false; }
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

async function safeEvents(client: any, params: any, fromBlock: bigint) {
  try {
    return await client.getContractEvents({ ...params, fromBlock, toBlock: "latest" });
  } catch {
    // Some public RPCs cap the block range; fall back to recent history in chunks.
    const latest: bigint = await client.getBlockNumber();
    const out: any[] = [];
    for (let to = latest; to > fromBlock && to > latest - 200_000n; to -= 10_000n) {
      const from = to - 9_999n > fromBlock ? to - 9_999n : fromBlock;
      out.push(...(await client.getContractEvents({ ...params, fromBlock: from, toBlock: to })));
    }
    return out;
  }
}

function useLiveVault(net: NetInfo, enabled = true): Vault {
  const { address, chainId: walletChain } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const chainId = net.chain.id;
  const dep = net.deployment!;
  const client = usePublicClient({ chainId });
  const { writeContractAsync } = useWriteContract();
  const [products, setProducts] = useState<Product[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [balance, setBalance] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const vault = dep.vault;
  const usdc = dep.usdc;
  const from = BigInt(Math.max(0, dep.block - 5_000));

  const refresh = useCallback(async () => {
    if (!client || !enabled) return;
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

    if (!address) {
      setPositions([]);
      setActivity([]);
      setBalance(0);
      setReady(true);
      return;
    }
    const bal = (await client.readContract({ address: usdc, abi: usdcAbi, functionName: "balanceOf", args: [address] })) as bigint;
    setBalance(Number(formatUnits(bal, 6)));

    const [deps, reds, brks, mints] = await Promise.all([
      safeEvents(client, { address: vault, abi: vaultAbi, eventName: "Deposited", args: { user: address } }, from),
      safeEvents(client, { address: vault, abi: vaultAbi, eventName: "Redeemed", args: { user: address } }, from),
      safeEvents(client, { address: vault, abi: vaultAbi, eventName: "BrokenEarly", args: { user: address } }, from),
      safeEvents(client, { address: usdc, abi: usdcAbi, eventName: "Transfer", args: { from: zeroAddress, to: address } }, from),
    ]);

    const mine: Position[] = [];
    for (const l of deps) {
      const id = Number(l.args.positionId);
      try {
        const owner = (await client.readContract({ address: vault, abi: vaultAbi, functionName: "ownerOf", args: [BigInt(id)] })) as string;
        if (owner.toLowerCase() !== address.toLowerCase()) continue;
        const p = (await client.readContract({ address: vault, abi: vaultAbi, functionName: "positions", args: [BigInt(id)] })) as unknown as any[];
        const productId = Number(p[4]);
        mine.push({ id, productId, bank: prods[productId]?.bank ?? "Partner bank", principal: Number(formatUnits(p[0], 6)), apyBps: Number(p[1]), start: Number(p[2]), maturity: Number(p[3]) });
      } catch {
        // burned receipts (redeemed or closed early) revert on ownerOf
      }
    }
    setPositions(mine.sort((a, b) => b.id - a.id));

    const bankOfPos = new Map<number, string>(deps.map((l: any) => [Number(l.args.positionId), prods[Number(l.args.productId)]?.bank ?? "Partner bank"]));
    const rows: (Omit<Activity, "at" | "id"> & { block: bigint; idx: number })[] = [
      ...mints.map((l: any) => ({ kind: "faucet" as const, amount: Number(formatUnits(l.args.value, 6)), tx: l.transactionHash, block: l.blockNumber, idx: l.logIndex })),
      ...deps.map((l: any) => ({ kind: "deposit" as const, bank: bankOfPos.get(Number(l.args.positionId)), amount: Number(formatUnits(l.args.amount, 6)), tx: l.transactionHash, block: l.blockNumber, idx: l.logIndex })),
      ...reds.map((l: any) => ({ kind: "redeem" as const, bank: bankOfPos.get(Number(l.args.positionId)), amount: Number(formatUnits(l.args.principal + l.args.interest, 6)), tx: l.transactionHash, block: l.blockNumber, idx: l.logIndex })),
      ...brks.map((l: any) => ({ kind: "break" as const, bank: bankOfPos.get(Number(l.args.positionId)), amount: Number(formatUnits(l.args.principal, 6)), tx: l.transactionHash, block: l.blockNumber, idx: l.logIndex })),
    ]
      .sort((a, b) => (a.block === b.block ? b.idx - a.idx : a.block > b.block ? -1 : 1))
      .slice(0, 12);
    const blocks = Array.from(new Set(rows.map((r) => r.block)));
    const times = new Map<bigint, number>();
    await Promise.all(blocks.map(async (b) => times.set(b, Number((await client.getBlock({ blockNumber: b })).timestamp))));
    setActivity(rows.map(({ block, idx, ...r }, i) => ({ ...r, id: i + 1, at: times.get(block) ?? now() })));
    setReady(true);
  }, [client, address, vault, usdc, from, enabled]);

  useEffect(() => {
    setReady(false);
    refresh().catch((e) => {
      setError(e.shortMessage || e.message);
      setReady(true);
    });
  }, [refresh]);

  const run = async (label: string, fn: () => Promise<`0x${string}`>) => {
    if (!address) {
      setError("Connect your wallet first.");
      throw new Error("no wallet");
    }
    setBusy(label);
    setError(null);
    try {
      if (walletChain !== chainId) await switchChainAsync({ chainId });
      const hash = await fn();
      await client!.waitForTransactionReceipt({ hash });
      await refresh();
    } catch (e: any) {
      setError(e.shortMessage || e.message);
      throw e;
    } finally {
      setBusy(null);
    }
  };
  const quiet = (p: Promise<void>) => p.then(() => true).catch(() => false);

  return {
    mode: "live",
    net,
    activity,
    ready,
    products,
    positions,
    balance,
    busy,
    error,
    clearError: () => setError(null),
    faucet: () => quiet(run("faucet", () => writeContractAsync({ address: usdc, abi: usdcAbi, functionName: "faucet", chainId }))),
    deposit: (productId, amount) =>
      quiet(
        (async () => {
          const value = parseUnits(String(amount), 6);
          const allowance = address ? ((await client!.readContract({ address: usdc, abi: usdcAbi, functionName: "allowance", args: [address, vault] })) as bigint) : 0n;
          if (allowance < value) {
            await run("approve", () => writeContractAsync({ address: usdc, abi: usdcAbi, functionName: "approve", args: [vault, value], chainId }));
          }
          await run("deposit", () => writeContractAsync({ address: vault, abi: vaultAbi, functionName: "deposit", args: [BigInt(productId), value], chainId }));
        })(),
      ),
    redeem: (id) => quiet(run(`redeem-${id}`, () => writeContractAsync({ address: vault, abi: vaultAbi, functionName: "redeem", args: [BigInt(id)], chainId }))),
    breakEarly: (id) => quiet(run(`break-${id}`, () => writeContractAsync({ address: vault, abi: vaultAbi, functionName: "breakEarly", args: [BigInt(id)], chainId }))),
  };
}

export function useVault(net: NetInfo): Vault {
  // LIVE is a build-time constant, so the hook order never changes between renders.
  if (!LIVE) return useDemoVault(net);
  const evmNet = net.kind === "evm" ? net : EVM_NETWORKS.find((n) => n.deployment)!;
  const evm = useLiveVault(evmNet, net.kind === "evm");
  const st = useStellarVault(net, net.kind === "stellar");
  return net.kind === "stellar" ? st : evm;
}
