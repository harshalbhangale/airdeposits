"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Position, Vault } from "@/lib/useVault";
import type { Profile } from "@/lib/profile";
import { clearProfile } from "@/lib/profile";
import { fmtUsd } from "@/lib/config";
import { bankMeta } from "@/lib/banks";
import { useStellarWallet } from "@/lib/stellarWallet";
import { BankLogo, useToast } from "./ui";

const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
export const payoutOf = (p: Position) => p.principal + (p.principal * p.apyBps * (p.maturity - p.start)) / (10_000 * 365 * 86_400);

function Copy({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="rounded-full border border-line px-3 py-1 text-xs text-ink-soft hover:border-ink hover:text-ink"
      onClick={() => {
        navigator.clipboard?.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? "Copied" : "Copy"}
    </button>
  );
}

const CHAINS = [
  { id: "stellar", name: "Stellar", logo: "/brands/stellar-mark.svg", live: true },
  { id: "solana", name: "Solana", badge: "S", color: "#9945FF" },
  { id: "base", name: "Base", badge: "B", color: "#0052FF" },
  { id: "ethereum", name: "Ethereum", badge: "E", color: "#627EEA" },
  { id: "arbitrum", name: "Arbitrum", logo: "/brands/arbitrum-mark.png" },
  { id: "robinhood", name: "Robinhood Chain", logo: "/brands/robinhood-mark.png" },
  { id: "polygon", name: "Polygon", badge: "P", color: "#8247E5" },
] as const;

function ChainMark({ c, size = 22 }: { c: (typeof CHAINS)[number]; size?: number }) {
  if ("logo" in c && c.logo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.logo} alt="" style={{ height: size, width: size }} className="object-contain" />;
  const b = c as { badge: string; color: string };
  return <span className="grid place-items-center rounded-full text-[11px] font-bold text-white" style={{ width: size, height: size, background: b.color }}>{b.badge}</span>;
}

export function AddMoney({ v, profile }: { v: Vault; profile: Profile }) {
  const toast = useToast();
  const w = useStellarWallet();
  const [tab, setTab] = useState<"bank" | "crypto">("crypto");
  const [chain, setChain] = useState<(typeof CHAINS)[number]["id"]>("stellar");
  const c = CHAINS.find((x) => x.id === chain)!;
  const fund = async () => {
    if ((await v.faucet()) === false) return;
    toast({ title: "10,000 USDC added", body: "Test USDC is in your account." });
  };

  return (
    <section className="rounded-3xl border border-line bg-card" aria-labelledby="add-h">
      <div className="flex flex-wrap items-end justify-between gap-4 px-6 pt-6">
        <div>
          <h2 id="add-h" className="font-display text-2xl font-semibold">Add money</h2>
          <p className="mt-1 text-ink-soft">Fund your account by bank transfer or with stablecoins.</p>
        </div>
        <div role="tablist" className="flex rounded-full border border-line p-1 text-sm">
          {([["crypto", "Stablecoins"], ["bank", "Bank transfer"]] as const).map(([k, t]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 ${tab === k ? "bg-lime font-medium text-black" : "text-ink-soft hover:text-ink"}`}>{t}</button>
          ))}
        </div>
      </div>

      {tab === "crypto" ? (
        <div className="grid gap-6 p-6 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-sm text-ink-soft">Send USDC on</p>
            <ul className="mt-3 space-y-2">
              {CHAINS.map((x) => (
                <li key={x.id}>
                  <button onClick={() => setChain(x.id)} aria-pressed={chain === x.id} className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${chain === x.id ? "border-lime bg-engrave-tint" : "border-line hover:border-ink-faint"}`}>
                    <ChainMark c={x} />
                    <span className="flex-1 font-medium">{x.name}</span>
                    {"live" in x && x.live ? <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-semibold text-black">Live on testnet</span> : <span className="text-xs text-ink-faint">Coming soon</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-line bg-black/40 p-6">
            {chain === "stellar" ? (
              w.address ? (
                <>
                  <p className="text-sm text-ink-soft">Your USDC deposit address on Stellar</p>
                  <p className="num mt-3 break-all rounded-xl bg-mist px-4 py-3 font-mono text-[15px]">{w.address}</p>
                  <div className="mt-3 flex items-center gap-3"><Copy text={w.address} /><span className="text-xs text-ink-faint">Send test USDC only. This is a testnet address.</span></div>
                  <div className="mt-8 border-t border-line pt-6">
                    <p className="font-medium">No test USDC yet?</p>
                    <p className="mt-1 text-sm text-ink-soft">Mint 10,000 test USDC straight into your account.</p>
                    <button className="btn-primary mt-4" disabled={v.busy === "faucet"} onClick={fund}>{v.busy === "faucet" ? "Adding…" : "Get 10,000 test USDC"}</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-medium">Connect a Stellar wallet</p>
                  <p className="mt-1 text-sm text-ink-soft">Your Freighter address becomes your USDC deposit address on Stellar.</p>
                  <button className="btn-primary mt-5" disabled={w.connecting} onClick={() => w.connect().catch((e) => toast({ title: "Couldn't connect", body: e.message }))}>{w.connecting ? "Connecting…" : "Connect Freighter"}</button>
                </>
              )
            ) : (
              <div className="flex h-full flex-col justify-center">
                <ChainMark c={c} size={36} />
                <p className="mt-5 font-display text-xl font-semibold">USDC on {c.name} is coming soon</p>
                <p className="mt-2 text-ink-soft">You&rsquo;ll get a personal deposit address on {c.name}. USDC sent there is converted 1:1 and lands in your account automatically.</p>
                <p className="mt-4 text-sm text-ink-faint">Don&rsquo;t send funds on {c.name} yet.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 p-6 lg:grid-cols-[1.15fr_1fr]">
          <div className="rounded-2xl border border-line">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-medium">Your USD account</p>
              <span className="flex gap-1.5 text-xs">{["ACH", "Wire", "SWIFT"].map((m) => <span key={m} className="rounded-full border border-line px-2.5 py-1 text-ink-soft">{m}</span>)}</span>
            </div>
            <dl className="divide-y divide-line text-[15px]">
              {[
                ["Account holder", profile.name],
                ["Bank", "US partner bank"],
                ["Account type", "Checking, USD"],
                ["Account number", "Issued when live accounts open"],
                ["Routing number", "Issued when live accounts open"],
                ["Reference", profile.ref],
              ].map(([k, val]) => (
                <div key={k} className="flex justify-between gap-6 px-5 py-3.5">
                  <dt className="text-ink-soft">{k}</dt>
                  <dd className={`num text-right ${val.startsWith("Issued") ? "text-ink-faint" : "font-medium"}`}>{val}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-2xl border border-line bg-black/40 p-6">
            <p className="font-medium">How bank transfers work</p>
            <ol className="mt-4 space-y-3 text-sm text-ink-soft">
              <li>1. Send dollars from any bank to the account above, with your reference.</li>
              <li>2. The money lands in an account in your name, ready to put into a CD.</li>
              <li>3. At maturity, choose to roll over, send it back to your bank, or take USDC.</li>
            </ol>
            <div className="mt-6 border-t border-line pt-6">
              <p className="text-sm text-ink-soft">Testnet preview: simulate an incoming transfer.</p>
              <button className="btn-primary mt-4" disabled={v.busy === "faucet" || !v.address} onClick={fund}>{v.busy === "faucet" ? "Receiving…" : "Simulate a $10,000 transfer"}</button>
              {!v.address && <p className="mt-2 text-xs text-ink-faint">Connect Freighter first, on the Stablecoins tab.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function MaturitySheet({ p, v, onClose }: { p: Position | null; v: Vault; onClose: () => void }) {
  const toast = useToast();
  const [choice, setChoice] = useState<"roll" | "usdc" | "bank">("usdc");
  const [busy, setBusy] = useState(false);
  useEffect(() => setChoice("usdc"), [p?.id]);
  const total = p ? payoutOf(p) : 0;
  const confirm = async () => {
    if (!p) return;
    setBusy(true);
    const ok = await v.redeem(p.id);
    if (ok !== false && choice === "roll") {
      const again = await v.deposit(p.productId, Math.floor(total * 100) / 100);
      if (again !== false) toast({ title: "Rolled over", body: `${fmtUsd(total)} is in a new ${bankMeta(p.bank).name} CD.` });
    } else if (ok !== false) toast({ title: "Paid out", body: `${fmtUsd(total)} USDC is back in your account.` });
    setBusy(false);
    if (ok !== false) onClose();
  };
  const opts = [
    ["usdc", "Get USDC", "Principal plus interest back to your account as USDC.", true],
    ["roll", "Roll over", "Put the full payout into a new CD at the same bank and term.", true],
    ["bank", "Send to my bank account", "Dollars to your own bank by ACH or wire. Available when live accounts open.", false],
  ] as const;
  return (
    <AnimatePresence>
      {p && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label="CD matured" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} className="fixed inset-x-4 top-[10vh] z-50 mx-auto max-w-[520px] rounded-3xl border border-line bg-card p-7">
            <p className="text-sm text-lime">CD matured</p>
            <p className="num mt-2 font-display text-[44px] font-semibold leading-none tracking-tight">{fmtUsd(total)}</p>
            <p className="mt-2 text-ink-soft">{fmtUsd(p.principal)} principal + {fmtUsd(total - p.principal)} interest from {bankMeta(p.bank).name}</p>
            <fieldset className="mt-7 space-y-2.5">
              <legend className="mb-3 font-medium">Where should it go?</legend>
              {opts.map(([k, t, d, enabled]) => (
                <button key={k} disabled={!enabled} onClick={() => setChoice(k)} aria-pressed={choice === k} className={`w-full rounded-2xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${choice === k ? "border-lime bg-engrave-tint" : "border-line hover:border-ink-faint"}`}>
                  <span className="block font-medium">{t}</span>
                  <span className="mt-1 block text-sm text-ink-soft">{d}</span>
                </button>
              ))}
            </fieldset>
            <div className="mt-7 flex gap-3">
              <button className="btn-quiet flex-1" onClick={onClose}>Not now</button>
              <button className="btn-primary flex-1" disabled={busy} onClick={confirm}>{busy ? "Confirming…" : choice === "roll" ? "Roll over" : "Get USDC"}</button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function Documents({ v }: { v: Vault }) {
  const cds = v.history ?? v.positions;
  const month = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return (
    <section className="rounded-3xl border border-line bg-card p-6" aria-labelledby="docs-h">
      <h2 id="docs-h" className="font-display text-2xl font-semibold">Documents</h2>
      <p className="mt-1 text-ink-soft">Confirmations and statements for your records and taxes.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        <li className="flex items-center justify-between gap-4 py-4">
          <span><span className="block font-medium">Account statement, {month}</span><span className="text-sm text-ink-faint">Every deposit, CD and payout this month</span></span>
          <Link className="btn-quiet !py-2 text-sm" href="/app/document?statement=1">View</Link>
        </li>
        {cds.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-4 py-4">
            <span className="flex items-center gap-3">
              <BankLogo name={p.bank} size={36} />
              <span><span className="block font-medium">CD confirmation #{p.id}</span><span className="text-sm text-ink-faint">{bankMeta(p.bank).name} · {fmtUsd(p.principal)} · opened {fmtDate(p.start)}{p.closed ? " · closed" : ""}</span></span>
            </span>
            <Link className="btn-quiet !py-2 text-sm" href={`/app/document?id=${p.id}`}>View</Link>
          </li>
        ))}
        <li className="flex items-center justify-between gap-4 py-4 opacity-50">
          <span><span className="block font-medium">Year-end interest statement</span><span className="text-sm text-ink-faint">For your tax return. Issued each January.</span></span>
          <span className="text-sm text-ink-faint">January</span>
        </li>
      </ul>
    </section>
  );
}

export function AccountPanel({ profile, v }: { profile: Profile; v: Vault }) {
  const w = useStellarWallet();
  return (
    <section className="rounded-3xl border border-line bg-card p-6" aria-labelledby="acct-h">
      <h2 id="acct-h" className="font-display text-2xl font-semibold">Account</h2>
      <dl className="mt-6 divide-y divide-line border-y border-line text-[15px]">
        {[
          ["Account holder", profile.name],
          ["Email", profile.email],
          ["Account reference", profile.ref],
          ["Country", profile.country],
          ["Type", profile.use === "personal" ? "Personal" : "Business"],
          ["Identity", `Verified with ${profile.idType.toLowerCase()} (testnet)`],
          ["Stellar wallet", w.address ?? "Not connected"],
        ].map(([k, val]) => (
          <div key={k} className="flex justify-between gap-6 py-3.5">
            <dt className="text-ink-soft">{k}</dt>
            <dd className="num break-all text-right font-medium">{val}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap gap-3">
        {v.net.vaultUrl && <a className="btn-quiet" href={v.net.vaultUrl} target="_blank" rel="noreferrer">View vault contract</a>}
        <button
          className="btn-quiet !text-warn"
          onClick={() => {
            w.disconnect();
            clearProfile();
            location.href = "/";
          }}
        >
          Sign out
        </button>
      </div>
    </section>
  );
}
