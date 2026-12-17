"use client";
// Stellar wallet state (Freighter), shared by the wallet pill and the vault hook.
import { useSyncExternalStore } from "react";
import cfg from "./stellar.json";

type TestSigner = { address: string; sign: (xdr: string) => Promise<string> };
declare global {
  interface Window {
    __AD_STELLAR_TEST__?: TestSigner;
  }
}

let address: string | null = null;
let connecting = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const KEY = "airdeposits-stellar-addr";

export function useStellarWallet() {
  const snap = useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => `${address ?? ""}|${connecting}`,
    () => "|false",
  );
  const [a, c] = snap.split("|");
  return { address: a || null, connecting: c === "true", connect, disconnect };
}

export function stellarAddress() {
  return address;
}

export async function restoreStellar() {
  if (typeof window === "undefined" || address) return;
  if (window.__AD_STELLAR_TEST__) {
    address = window.__AD_STELLAR_TEST__.address;
    emit();
    return;
  }
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return;
    const f = await import("@stellar/freighter-api");
    const ok = await f.isAllowed();
    if (!ok.isAllowed) return;
    const r = await f.getAddress();
    if (r.address) {
      address = r.address;
      emit();
    }
  } catch {}
}

export async function connect(): Promise<string> {
  connecting = true;
  emit();
  try {
    const t = window.__AD_STELLAR_TEST__;
    if (t) {
      address = t.address;
      return address;
    }
    const f = await import("@stellar/freighter-api");
    const conn = await f.isConnected();
    if (!conn.isConnected) {
      window.open("https://www.freighter.app/", "_blank");
      throw new Error("Install the Freighter wallet to use Stellar testnet, then try again.");
    }
    const r = await f.requestAccess();
    if (r.error || !r.address) throw new Error(String(r.error ?? "Freighter did not share an address."));
    const net = await f.getNetwork();
    if (net.networkPassphrase && net.networkPassphrase !== cfg.passphrase) throw new Error("Switch Freighter to Testnet, then try again.");
    address = r.address;
    try { localStorage.setItem(KEY, "1"); } catch {}
    return address;
  } finally {
    connecting = false;
    emit();
  }
}

export function disconnect() {
  address = null;
  try { localStorage.removeItem(KEY); } catch {}
  emit();
}

export async function signXdr(xdr: string): Promise<string> {
  const t = window.__AD_STELLAR_TEST__;
  if (t) return t.sign(xdr);
  const f = await import("@stellar/freighter-api");
  const r = await f.signTransaction(xdr, { networkPassphrase: cfg.passphrase, address: address ?? undefined });
  if (r.error) throw new Error(typeof r.error === "string" ? r.error : (r.error as any).message ?? "Signing was cancelled.");
  return r.signedTxXdr;
}
