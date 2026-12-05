"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { Logo } from "@/components/Nav";
import { useVault, type Position } from "@/lib/useVault";
import { LIVE, TARGET_CHAIN, fmtUsd, interest } from "@/lib/config";

function useNow(ms = 1000) {
  const [t, setT] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const id = setInterval(() => setT(Date.now() / 1000), ms);
    return () => clearInterval(id);
  }, [ms]);
  return t;
}

const short = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

function WalletButton() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  if (!LIVE) {
    return <span className="rounded-full border border-line bg-white px-4 py-2 text-sm text-ink-soft">Demo wallet</span>;
  }
  if (!isConnected) {
    return (
      <button className="btn-primary !py-2.5" disabled={isPending} onClick={() => connect({ connector: connectors[0], chainId: TARGET_CHAIN.id })}>
        {isPending ? "Connecting…" : "Connect wallet"}
      </button>
    );
  }
  if (chainId !== TARGET_CHAIN.id) {
    return (
      <button className="btn !py-2.5 bg-warn text-white" onClick={() => switchChain({ chainId: TARGET_CHAIN.id })}>
        Switch to {TARGET_CHAIN.name}
      </button>
    );
  }
  return (
    <button className="btn-quiet !py-2.5" onClick={() => disconnect()} title="Disconnect">
      <span className="h-2 w-2 rounded-full bg-engrave" aria-hidden="true" />
      {short(address)}
    </button>
  );
}

export default function AppPage() {
  const v = useVault();
  const { isConnected } = useAccount();
  const now = useNow();
  const canAct = !LIVE || isConnected;

  const [productId, setProductId] = useState(0);
  const [amount, setAmount] = useState("1000");
  const product = v.products[productId];
  const amt = Number(amount) || 0;
  const quote = product ? interest(amt, product.apyBps, product.termDays) : 0;

  const totals = useMemo(() => {
    let principal = 0;
    let earned = 0;
    for (const p of v.positions) {
      principal += p.principal;
      const end = Math.min(now, p.maturity);
      earned += (p.principal * p.apyBps * Math.max(0, end - p.start)) / (10_000 * 365 * 86_400);
    }
    const next = v.positions.filter((p) => p.maturity > now).sort((a, b) => a.maturity - b.maturity)[0];
    return { principal, earned, next };
  }, [v.positions, now]);

  return (
    <main className="min-h-screen">
      <header className="border-b border-line bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-page items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-sm text-ink-soft sm:flex">
              <span className="h-2 w-2 rounded-full bg-arb" aria-hidden="true" />
              {TARGET_CHAIN.name}
            </span>
            <WalletButton />
          </div>
        </div>
      </header>

      {!LIVE && (
        <div className="border-b border-engrave/20 bg-engrave-tint">
          <p className="mx-auto max-w-page px-6 py-2.5 text-sm text-engrave-deep">
            Demo mode: balances and deposits are simulated in your browser. Deploy the contracts to Arbitrum Sepolia to use a real wallet.
          </p>
        </div>
      )}

      <div className="mx-auto max-w-page px-6 py-10">
        <section className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-4" aria-label="Summary">
          {[
            ["Wallet balance", fmtUsd(v.balance), "USDC"],
            ["On fixed deposit", fmtUsd(totals.principal), `${v.positions.length} deposit${v.positions.length === 1 ? "" : "s"}`],
            ["Interest earned so far", fmtUsd(totals.earned, 4), "Updates every second"],
            ["Next maturity", totals.next ? fmtDate(totals.next.maturity) : "None yet", totals.next ? fmtUsd(totals.next.principal) : "Open a deposit"],
          ].map(([label, value, sub]) => (
            <div key={label} className="bg-white p-6">
              <p className="text-sm text-ink-faint">{label}</p>
              <p className="num mt-2 font-display text-[26px] font-semibold tracking-tight">{value}</p>
              <p className="mt-1 text-sm text-ink-faint">{sub}</p>
            </div>
          ))}
        </section>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_1.15fr]">
          <section aria-labelledby="open-heading" className="rounded-3xl border border-line bg-white p-7">
            <div className="flex items-center justify-between gap-4">
              <h1 id="open-heading" className="font-display text-2xl font-semibold">Open a deposit</h1>
              <button className="text-sm font-medium text-engrave hover:text-engrave-deep disabled:opacity-50" disabled={!canAct || v.busy === "faucet"} onClick={v.faucet}>
                {v.busy === "faucet" ? "Sending…" : "Get 10,000 test USDC"}
              </button>
            </div>

            <fieldset className="mt-6">
              <legend className="text-sm text-ink-soft">Choose a bank and term</legend>
              <div className="mt-3 space-y-2">
                {v.products.map((p) => (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3.5 transition-colors ${
                      productId === p.id ? "border-ink bg-paper" : "border-line hover:border-ink-faint"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input type="radio" name="product" className="accent-ink" checked={productId === p.id} onChange={() => setProductId(p.id)} />
                      <span>
                        <span className="block font-medium">{p.bank}</span>
                        <span className="text-sm text-ink-faint">{p.termDays >= 365 ? `${Math.round(p.termDays / 365)} year` : `${Math.round(p.termDays / 30)} months`}</span>
                      </span>
                    </span>
                    <span className="num font-display text-xl font-semibold text-engrave">{(p.apyBps / 100).toFixed(2)}%</span>
                  </label>
                ))}
                {!v.ready && <p className="text-sm text-ink-faint">Loading rates…</p>}
              </div>
            </fieldset>

            <label htmlFor="amt" className="mt-6 block text-sm text-ink-soft">Amount</label>
            <div className="mt-2 flex items-center rounded-2xl border border-line px-4 focus-within:border-ink">
              <input
                id="amt"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                className="num w-full bg-transparent py-3.5 font-display text-2xl font-semibold outline-none"
              />
              <button className="text-sm text-ink-soft hover:text-ink" onClick={() => setAmount(String(Math.floor(v.balance)))}>Max</button>
              <span className="ml-3 text-ink-faint">USDC</span>
            </div>

            {product && (
              <dl className="mt-5 space-y-2 rounded-2xl bg-paper p-4 text-sm">
                <div className="flex justify-between"><dt className="text-ink-soft">Interest at maturity</dt><dd className="num font-medium text-engrave">+{fmtUsd(quote)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-soft">You get back</dt><dd className="num font-medium">{fmtUsd(amt + quote)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-soft">Matures on</dt><dd className="num">{fmtDate(now + product.termDays * 86_400)}</dd></div>
              </dl>
            )}

            <AnimatePresence>
              {v.error && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 rounded-xl bg-warn/10 px-4 py-3 text-sm text-warn" role="alert">
                  {v.error} <button className="ml-2 underline" onClick={v.clearError}>Dismiss</button>
                </motion.p>
              )}
            </AnimatePresence>

            <button
              className="btn-primary mt-6 w-full !py-4"
              disabled={!canAct || !product || amt <= 0 || v.busy === "deposit" || v.busy === "approve"}
              onClick={() => v.deposit(productId, amt)}
            >
              {!canAct ? "Connect a wallet to deposit" : v.busy === "approve" ? "Approving USDC…" : v.busy === "deposit" ? "Opening deposit…" : `Deposit ${amt ? fmtUsd(amt, 0) : ""}`}
            </button>
            <p className="mt-3 text-center text-xs text-ink-faint">Each deposit mints a receipt to your wallet. Breaking early returns your principal without interest.</p>
          </section>

          <section aria-labelledby="mine-heading">
            <h2 id="mine-heading" className="font-display text-2xl font-semibold">Your deposits</h2>
            {v.positions.length === 0 ? (
              <div className="mt-5 rounded-3xl border border-dashed border-line p-10 text-center">
                <p className="font-medium">No deposits yet</p>
                <p className="mt-1 text-sm text-ink-soft">Get test USDC, pick a bank and term, then open your first deposit.</p>
              </div>
            ) : (
              <ul className="mt-5 space-y-4">
                <AnimatePresence initial={false}>
                  {v.positions.map((p) => (
                    <PositionRow key={p.id} p={p} now={now} v={v} />
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function PositionRow({ p, now, v }: { p: Position; now: number; v: ReturnType<typeof useVault> }) {
  const total = p.maturity - p.start;
  const progress = Math.min(1, Math.max(0, (now - p.start) / total));
  const matured = now >= p.maturity;
  const earned = (p.principal * p.apyBps * Math.max(0, Math.min(now, p.maturity) - p.start)) / (10_000 * 365 * 86_400);
  const daysLeft = Math.max(0, Math.ceil((p.maturity - now) / 86_400));

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      className="overflow-hidden rounded-3xl border border-line bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink-faint">Receipt #{p.id} · {p.bank}</p>
          <p className="num mt-1 font-display text-2xl font-semibold">{fmtUsd(p.principal)}</p>
        </div>
        <div className="text-right">
          <p className="num font-display text-xl font-semibold text-engrave">{(p.apyBps / 100).toFixed(2)}%</p>
          <p className="text-sm text-ink-faint">{matured ? "Matured" : `${daysLeft} days left`}</p>
        </div>
      </div>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Time to maturity">
        <div className="h-full rounded-full bg-engrave" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
        <span className="text-ink-soft">Earned <span className="num font-medium text-ink">{fmtUsd(earned, 4)}</span></span>
        <span className="text-ink-soft">Matures {fmtDate(p.maturity)}</span>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {matured ? (
          <button className="btn-primary !py-2.5" disabled={v.busy === `redeem-${p.id}`} onClick={() => v.redeem(p.id)}>
            {v.busy === `redeem-${p.id}` ? "Withdrawing…" : "Withdraw principal + interest"}
          </button>
        ) : (
          <>
            <button className="btn-quiet !py-2.5" disabled={v.busy === `break-${p.id}`} onClick={() => v.breakEarly(p.id)}>
              {v.busy === `break-${p.id}` ? "Breaking…" : "Break early"}
            </button>
            {v.fastForward && (
              <button className="btn !py-2.5 text-ink-soft hover:text-ink" onClick={() => v.fastForward!(p.id)}>
                Skip to maturity (demo)
              </button>
            )}
          </>
        )}
      </div>
    </motion.li>
  );
}
