"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Account, Address, Contract, nativeToScVal, rpc, scValToNative, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import cfg from "./stellar.json";
import type { NetInfo } from "./config";
import type { Activity, Position, Product, Vault } from "./useVault";
import { useStellarWallet, signXdr, restoreStellar } from "./stellarWallet";

const D = 10_000_000; // 7 decimals
const server = new rpc.Server(cfg.rpc);
const vault = new Contract(cfg.vault);
const usdc = new Contract(cfg.usdc);
const num = (v: bigint | number) => Number(v) / D;
const i128 = (n: number) => nativeToScVal(BigInt(Math.round(n * D)), { type: "i128" });
const u32 = (n: number) => nativeToScVal(n, { type: "u32" });
const u64 = (n: number) => nativeToScVal(BigInt(n), { type: "u64" });
const addr = (a: string) => new Address(a).toScVal();

async function read(op: xdr.Operation) {
  const tx = new TransactionBuilder(new Account(cfg.admin, "0"), { fee: "100", networkPassphrase: cfg.passphrase }).addOperation(op).setTimeout(30).build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(sim.error);
  return sim.result ? scValToNative(sim.result.retval) : undefined;
}

const friendly = (e: any): string => {
  const m: string = e?.message ?? String(e);
  if (/Error\(Contract, #4\)/.test(m)) return "That amount is below this CD's minimum.";
  if (/Error\(Contract, #8\)/.test(m)) return "This CD hasn't matured yet.";
  if (/insufficient balance/.test(m) || /Error\(WasmVm, InvalidAction\)/.test(m)) return "Not enough test USDC. Tap Add USDC first.";
  if (/declined|rejected|cancel/i.test(m)) return "You cancelled the request in your wallet.";
  return m.length > 180 ? m.slice(0, 180) + "…" : m;
};

export function useStellarVault(net: NetInfo, enabled: boolean): Vault {
  const { address } = useStellarWallet();
  const [products, setProducts] = useState<Product[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [history, setHistory] = useState<Position[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [balance, setBalance] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (enabled) restoreStellar();
  }, [enabled]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const raw = (await read(vault.call("products"))) as any[];
    const prods: Product[] = raw.map((p) => ({ id: Number(p.id), bank: p.bank, apyBps: Number(p.apy_bps), termDays: Math.round(Number(p.term_secs) / 86_400), minAmount: num(p.min_amount), active: p.active }));
    setProducts(prods);
    if (!address) {
      setPositions([]);
      setHistory([]);
      setActivity([]);
      setBalance(0);
      setReady(true);
      return;
    }
    const [bal, pos] = await Promise.all([read(usdc.call("balance", addr(address))), read(vault.call("positions", addr(address)))]);
    setBalance(num(bal as bigint));
    const all: Position[] = ((pos as any[]) ?? [])
      .map((p) => ({ id: Number(p.id), productId: Number(p.product_id), bank: p.bank, principal: num(p.principal), apyBps: Number(p.apy_bps), start: Number(p.start), maturity: Number(p.maturity), closed: Boolean(p.closed) }))
      .sort((a, b) => b.id - a.id);
    setHistory(all);
    setPositions(all.filter((p) => !p.closed));
    try {
      const latest = (await server.getLatestLedger()).sequence;
      const me = addr(address).toXDR("base64");
      const filters = [{ type: "contract" as const, contractIds: [cfg.vault, cfg.usdc], topics: [["*", me]] }];
      // The RPC scans a limited ledger window per call, so page forward with the cursor.
      let page = await server.getEvents({ startLedger: Math.max(cfg.deployLedger, latest - 110_000), filters, limit: 200 });
      const events = [...page.events];
      for (let i = 0; i < 14 && page.cursor; i++) {
        const next = await server.getEvents({ cursor: page.cursor, filters, limit: 200 });
        events.push(...next.events);
        if (next.cursor === page.cursor || (next.events.length === 0 && Number(BigInt(next.cursor.split("-")[0]) >> 32n) >= latest)) break;
        page = next;
      }
      const res = { events };
      const bankOf = new Map<number, string>();
      const rows: Activity[] = [];
      for (const ev of res.events) {
        const kind = scValToNative(ev.topic[0]) as string;
        const v = scValToNative(ev.value);
        const at = Math.floor(new Date(ev.ledgerClosedAt).getTime() / 1000);
        if (kind === "mint") rows.push({ id: 0, kind: "faucet", amount: num(v), at, tx: ev.txHash });
        else if (kind === "deposit") {
          const bank = prods[Number(v[1])]?.bank;
          bankOf.set(Number(v[0]), bank);
          rows.push({ id: 0, kind: "deposit", bank, amount: num(v[2]), at, tx: ev.txHash });
        } else if (kind === "redeem") rows.push({ id: 0, kind: "redeem", bank: bankOf.get(Number(v[0])), amount: num(v[1]), at, tx: ev.txHash });
        else if (kind === "break") rows.push({ id: 0, kind: "break", bank: bankOf.get(Number(v[0])), amount: num(v[1]), at, tx: ev.txHash });
      }
      setActivity(rows.reverse().slice(0, 12).map((r, i) => ({ ...r, id: i + 1 })));
    } catch {
      // Event history is best-effort; balances and CDs above are read from contract state.
    }
    setReady(true);
  }, [enabled, address]);

  useEffect(() => {
    if (!enabled) return;
    setReady(false);
    refresh().catch((e) => {
      setError(friendly(e));
      setReady(true);
    });
  }, [refresh, enabled]);

  const lock = useRef(false);
  const run = async (label: string, op: xdr.Operation) => {
    if (lock.current) {
      setError("Another transaction is still confirming. Try again in a few seconds.");
      return false;
    }
    if (!address) {
      setError("Connect your Stellar wallet first.");
      return false;
    }
    lock.current = true;
    setBusy(label);
    setError(null);
    try {
      let acct;
      try {
        acct = await server.getAccount(address);
      } catch {
        await server.requestAirdrop(address); // new testnet account: fund it with test XLM for fees
        acct = await server.getAccount(address);
      }
      const tx = new TransactionBuilder(acct, { fee: "1000000", networkPassphrase: cfg.passphrase }).addOperation(op).setTimeout(120).build();
      const prepared = await server.prepareTransaction(tx);
      const signed = TransactionBuilder.fromXDR(await signXdr(prepared.toXDR()), cfg.passphrase);
      const sent = await server.sendTransaction(signed);
      if (sent.status === "ERROR") throw new Error("The network rejected the transaction.");
      for (let i = 0; i < 40; i++) {
        const g = await server.getTransaction(sent.hash);
        if (g.status === "SUCCESS") break;
        if (g.status === "FAILED") throw new Error("The transaction failed onchain.");
        await new Promise((r) => setTimeout(r, 1200));
      }
      await refresh();
      return true;
    } catch (e) {
      setError(friendly(e));
      return false;
    } finally {
      lock.current = false;
      setBusy(null);
    }
  };

  return {
    mode: "live",
    net,
    activity,
    ready,
    products,
    positions,
    history,
    address,
    balance,
    busy,
    error,
    clearError: () => setError(null),
    faucet: () => run("faucet", usdc.call("mint", addr(address ?? cfg.admin), i128(10_000))),
    deposit: (productId, amount) => run("deposit", vault.call("deposit", addr(address ?? cfg.admin), u32(productId), i128(amount))),
    redeem: (id) => run(`redeem-${id}`, vault.call("redeem", addr(address ?? cfg.admin), u64(id))),
    breakEarly: (id) => run(`break-${id}`, vault.call("break_early", addr(address ?? cfg.admin), u64(id))),
    fastForward: (id) => {
      run(`ff-${id}`, vault.call("simulate_maturity", addr(address ?? cfg.admin), u64(id)));
    },
  };
}
