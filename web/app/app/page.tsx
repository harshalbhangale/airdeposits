"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { useVault, type Position, type Vault } from "@/lib/useVault";
import { LIVE, NETWORKS, type NetInfo, fmtUsd } from "@/lib/config";
import { useStellarWallet } from "@/lib/stellarWallet";
import { bankMeta } from "@/lib/banks";
import { Avatar, BankLogo, Icon, Ring, Svg, ToastProvider, useToast } from "@/components/app/ui";
import { DepositSheet } from "@/components/app/DepositSheet";
import { AccountPanel, AddMoney, Documents, MaturitySheet } from "@/components/app/Flow";
import { useProfile } from "@/lib/profile";
import { Guilloche } from "@/components/Guilloche";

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
const termLabel = (d: number) => (d >= 365 ? `${Math.round(d / 365)} yr` : `${Math.round(d / 30)} mo`);
const earnedOf = (p: Position, now: number) => (p.principal * p.apyBps * Math.max(0, Math.min(now, p.maturity) - p.start)) / (10_000 * 365 * 86_400);
const DEMO_ADDR = "0x7a3f4c19e2b8d05a6f1e3c9b7d2a84e5f06c91c2";
const BAR = ["#CCFF00", "#FFFFFF", "#5A5A5A"];

function StellarPill() {
  const w = useStellarWallet();
  const [err, setErr] = useState<string | null>(null);
  if (!w.address)
    return (
      <span className="flex items-center gap-3">
        {err && <span className="hidden max-w-[260px] text-right text-xs text-warn md:block">{err}</span>}
        <button className="btn-primary !py-2.5" disabled={w.connecting} onClick={() => { setErr(null); w.connect().catch((e) => setErr(e.message)); }}>
          {w.connecting ? "Connecting…" : "Connect Freighter"}
        </button>
      </span>
    );
  return (
    <button className="flex items-center gap-2.5 rounded-full border border-line bg-card py-1.5 pl-1.5 pr-4 text-sm hover:border-ink" onClick={w.disconnect} title="Disconnect">
      <Avatar seed={w.address} />
      <span className="num">{w.address.slice(0, 4)}…{w.address.slice(-4)}</span>
    </button>
  );
}

function WalletPill({ net }: { net: NetInfo }) {
  if (net.kind === "stellar") return <StellarPill />;
  return <EvmPill net={net} />;
}

function EvmPill({ net }: { net: NetInfo }) {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  if (!LIVE)
    return (
      <span className="flex items-center gap-2.5 rounded-full border border-line bg-card py-1.5 pl-1.5 pr-4 text-sm">
        <Avatar seed={DEMO_ADDR} />
        <span className="num">{short(DEMO_ADDR)}</span>
      </span>
    );
  if (!isConnected)
    return (
      <button className="btn-primary !py-2.5" disabled={isPending} onClick={() => connect({ connector: connectors[0], chainId: net.chain.id })}>
        {isPending ? "Connecting…" : "Connect wallet"}
      </button>
    );
  if (chainId !== net.chain.id)
    return <button className="btn !py-2.5 bg-warn font-semibold text-black" onClick={() => switchChain({ chainId: net.chain.id })}>Switch to {net.label}</button>;
  return (
    <button className="flex items-center gap-2.5 rounded-full border border-line bg-card py-1.5 pl-1.5 pr-4 text-sm hover:border-ink" onClick={() => disconnect()} title="Disconnect">
      <Avatar seed={address!} />
      <span className="num">{short(address)}</span>
    </button>
  );
}

function NetworkSwitch({ net, onChange }: { net: NetInfo; onChange: (id: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Network" className="hidden items-center gap-1 rounded-full border border-line bg-card p-1 text-sm sm:flex">
      {NETWORKS.map((n) => {
        const on = n.chain.id === net.chain.id;
        const live = Boolean(n.deployment);
        return (
          <button
            key={n.chain.id}
            role="radio"
            aria-checked={on}
            disabled={!live}
            onClick={() => onChange(n.chain.id)}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition-colors ${on ? "bg-lime font-medium text-black" : "text-ink-soft hover:text-ink"} disabled:opacity-40`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={n.logo} alt="" className={`h-4 w-auto ${on ? "brightness-0" : ""}`} />
            {n.label}
            {on && (
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-black opacity-50" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-black" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

type View = "overview" | "add" | "cds" | "activity" | "documents" | "account";
const VIEWS: [View, string, React.ReactNode][] = [
  ["overview", "Overview", Icon.overview],
  ["add", "Add money", <path key="a" d="M12 5v14M5 12h14" />],
  ["cds", "CDs", Icon.deposits],
  ["activity", "Transactions", Icon.activity],
  ["documents", "Documents", Icon.docs],
  ["account", "Account", <path key="u" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0" />],
];

function Sidebar({ net, view, onView }: { net: NetInfo; view: View; onView: (v: View) => void }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-line bg-card px-5 py-6 lg:flex">
      <Link href="/" className="flex items-center gap-2.5 px-2 font-display text-[19px] font-semibold tracking-tight">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/airdeposits-icon.png" alt="" width={30} height={30} className="rounded-[8px]" />
        Air Deposits
      </Link>
      <nav className="mt-10 space-y-1" aria-label="Main">
        {VIEWS.map(([key, label, icon]) => (
          <button key={key} onClick={() => onView(key)} aria-current={view === key ? "page" : undefined} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition-colors ${view === key ? "bg-mist font-medium text-ink" : "text-ink-soft hover:bg-mist hover:text-ink"}`}>
            <Svg d={icon} />
            {label}
          </button>
        ))}
      </nav>
      <div className="mt-auto space-y-3">
        <div className="rounded-2xl border border-line p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <p className="flex items-center gap-2 text-sm font-medium">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={net.logo} alt="" className="h-4 w-auto" />
            {net.label}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-faint">{net.kind === "stellar" ? "Testnet. Deposits settle in test USDC on Stellar, through our Soroban vault." : `Testnet. Deposits settle in test USDC on ${net.label}.`}</p>
          {net.vaultUrl && (
            <a className="mt-2 block text-xs font-medium text-engrave hover:underline" href={net.vaultUrl} target="_blank" rel="noreferrer">
              View vault contract
            </a>
          )}
        </div>
        <a href="https://t.me/Buddyharshal" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-ink-soft hover:text-ink">
          <Svg d={Icon.help} /> Help
        </a>
      </div>
    </aside>
  );
}

function Portfolio({ v, now, onOpen, onAdd }: { v: Vault; now: number; onOpen: () => void; onAdd: () => void }) {
  const toast = useToast();
  const inCds = v.positions.reduce((a, p) => a + p.principal, 0);
  const earned = v.positions.reduce((a, p) => a + earnedOf(p, now), 0);
  const total = v.balance + inCds + earned;
  const perDay = v.positions.reduce((a, p) => a + (now < p.maturity ? (p.principal * p.apyBps) / 10_000 / 365 : 0), 0);
  const avgApy = inCds ? v.positions.reduce((a, p) => a + p.apyBps * p.principal, 0) / inCds / 100 : 0;
  const next = v.positions.filter((p) => p.maturity > now).sort((a, b) => a.maturity - b.maturity)[0];
  const byBank = useMemo(() => {
    const m = new Map<string, number>();
    v.positions.forEach((p) => m.set(p.bank, (m.get(p.bank) ?? 0) + p.principal));
    return Array.from(m.entries());
  }, [v.positions]);

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-line bg-card p-8 text-white sm:p-10" aria-label="Portfolio">
      <Guilloche className="pointer-events-none absolute -right-32 -top-40 h-[560px] w-[560px] text-lime opacity-[0.10]" />
      <div className="relative flex flex-wrap items-start justify-between gap-8">
        <div>
          <p className="text-sm text-white/60">Total value</p>
          <p className="num mt-2 font-display text-[52px] font-semibold leading-none tracking-tight sm:text-[64px]">{fmtUsd(total)}</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-white/70">
            <span className="rounded-full bg-lime/15 px-2.5 py-1 font-medium text-lime">+{fmtUsd(earned, 4)}</span>
            interest earned{perDay > 0 && <span className="text-white/50">· {fmtUsd(perDay)} a day</span>}
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn border border-white/25 !py-3 text-white hover:border-white" onClick={onAdd}>Add money</button>
          <button className="btn-primary !py-3" onClick={onOpen}>Open a CD</button>
        </div>
      </div>

      <dl className="relative mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-6 sm:grid-cols-4">
        {[
          ["Wallet", fmtUsd(v.balance), "USDC, ready to deposit"],
          ["In CDs", fmtUsd(inCds), `${v.positions.length} active`],
          ["Average rate", inCds ? `${avgApy.toFixed(2)}%` : "—", "Fixed, weighted"],
          ["Next payout", next ? fmtDate(next.maturity) : "—", "Principal + interest"],
        ].map(([k, val, sub]) => (
          <div key={k}>
            <dt className="text-sm text-white/55">{k}</dt>
            <dd className="num mt-1 font-display text-2xl font-semibold">{val}</dd>
            <dd className="text-xs text-white/45">{sub}</dd>
          </div>
        ))}
      </dl>

      {byBank.length > 0 && (
        <div className="relative mt-8">
          <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
            {byBank.map(([b, amt], i) => (
              <motion.div key={b} initial={{ width: 0 }} animate={{ width: `${(amt / inCds) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} style={{ background: BAR[i % 3] }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-5 text-xs text-white/65">
            {byBank.map(([b, amt], i) => (
              <span key={b} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: BAR[i % 3] }} />
                {bankMeta(b).name} · {Math.round((amt / inCds) * 100)}%
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function Rates({ v, onPick }: { v: Vault; onPick: (id: number) => void }) {
  const best = Math.max(0, ...v.products.map((p) => p.apyBps));
  return (
    <section id="rates" aria-labelledby="rates-h">
      <div className="flex items-end justify-between">
        <h2 id="rates-h" className="font-display text-xl font-semibold">Today’s rates</h2>
        <p className="text-xs text-ink-faint">Rates shown are illustrative</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {v.products.map((p) => (
          <button key={p.id} onClick={() => onPick(p.id)} className="group relative rounded-3xl border border-line bg-card p-5 text-left transition-all hover:-translate-y-0.5 hover:border-ink-faint hover:shadow-[0_24px_60px_-30px_rgba(204,255,0,.25)]">
            {p.apyBps === best && <span className="absolute right-4 top-4 rounded-full bg-engrave-tint px-2.5 py-1 text-[11px] font-medium text-lime">Best rate</span>}
            <BankLogo name={p.bank} size={44} />
            <p className="mt-4 font-medium">{bankMeta(p.bank).name}</p>
            <p className="text-sm text-ink-faint">{termLabel(p.termDays)} CD · min {fmtUsd(p.minAmount, 0)}</p>
            <div className="mt-5 flex items-end justify-between">
              <p className="num font-display text-[34px] font-semibold leading-none text-engrave">
                {(p.apyBps / 100).toFixed(2)}
                <span className="text-lg">%</span>
              </p>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink-soft transition-colors group-hover:border-lime group-hover:bg-lime group-hover:text-black" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function Positions({ v, now, onOpen, onMature }: { v: Vault; now: number; onOpen: () => void; onMature: (p: Position) => void }) {
  const toast = useToast();
  return (
    <section id="cds" aria-labelledby="cds-h" className="rounded-3xl border border-line bg-card">
      <div className="flex items-center justify-between px-6 pb-2 pt-6">
        <h2 id="cds-h" className="font-display text-xl font-semibold">Your CDs</h2>
        <span className="text-sm text-ink-faint">{v.positions.length} active</span>
      </div>
      {v.positions.length === 0 ? (
        <div className="px-6 pb-10 pt-6 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-paper text-ink-soft"><Svg d={Icon.deposits} size={26} /></div>
          <p className="mt-4 font-medium">No CDs yet</p>
          <p className="mt-1 text-sm text-ink-soft">Pick a bank and term to put your USDC to work.</p>
          <button className="btn-primary mt-5 !py-2.5" onClick={onOpen}>Open a CD</button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] whitespace-nowrap text-left text-sm">
            <thead className="text-ink-faint">
              <tr className="border-b border-line">
                <th className="px-6 py-3 font-normal">Bank</th>
                <th className="px-3 py-3 font-normal">Principal</th>
                <th className="px-3 py-3 font-normal">Rate</th>
                <th className="px-3 py-3 font-normal">Earned</th>
                <th className="px-3 py-3 font-normal">Matures</th>
                <th className="px-6 py-3 text-right font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="num">
              <AnimatePresence initial={false}>
                {v.positions.map((p) => {
                  const prog = Math.min(1, Math.max(0, (now - p.start) / (p.maturity - p.start)));
                  const matured = now >= p.maturity;
                  const days = Math.max(0, Math.ceil((p.maturity - now) / 86_400));
                  return (
                    <motion.tr key={p.id} layout initial={{ opacity: 0, backgroundColor: "rgba(204,255,0,.18)" }} animate={{ opacity: 1, backgroundColor: "rgba(0,0,0,0)" }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} className="border-b border-line last:border-0">
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-3">
                          <BankLogo name={p.bank} size={36} />
                          <span>
                            <span className="block font-medium">{bankMeta(p.bank).name}</span>
                            <span className="text-xs text-ink-faint">Receipt #{p.id} · {termLabel(Math.round((p.maturity - p.start) / 86_400))}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-4 font-medium">{fmtUsd(p.principal)}</td>
                      <td className="px-3 py-4 text-engrave">{(p.apyBps / 100).toFixed(2)}%</td>
                      <td className="px-3 py-4">+{fmtUsd(earnedOf(p, now), 4)}</td>
                      <td className="px-3 py-4">
                        <span className="flex items-center gap-3">
                          <Ring value={prog} size={34} done={matured} />
                          <span>
                            <span className="block">{fmtDate(p.maturity)}</span>
                            <span className={`text-xs ${matured ? "font-medium text-engrave" : "text-ink-faint"}`}>{matured ? "Ready to withdraw" : `${days} days left`}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        {matured ? (
                          <button
                            className="btn-primary !px-4 !py-2 text-sm"
                            disabled={v.busy === `redeem-${p.id}`}
                            onClick={() => onMature(p)}
                          >
                            {v.busy === `redeem-${p.id}` ? "Paying out…" : "Collect payout"}
                          </button>
                        ) : (
                          <span className="inline-flex gap-1">
                            {v.fastForward && (
                              <button className="rounded-full px-3 py-2 text-xs text-ink-faint hover:bg-paper hover:text-ink" disabled={!!v.busy} onClick={() => v.fastForward!(p.id)} title="Testnet only">
                                {v.busy === `ff-${p.id}` ? "Simulating…" : "Simulate maturity"}
                              </button>
                            )}
                            <button
                              className="btn-quiet !px-4 !py-2 text-sm"
                              disabled={v.busy === `break-${p.id}`}
                              onClick={async () => {
                                if ((await v.breakEarly(p.id)) === false) return;
                                toast({ title: "CD closed early", body: `${fmtUsd(p.principal)} returned to your wallet.` });
                              }}
                            >
                              {v.busy === `break-${p.id}` ? "Closing…" : "Withdraw early"}
                            </button>
                          </span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ActivityList({ v, all = false }: { v: Vault; all?: boolean }) {
  const Row = ({ tx, children }: { tx?: string; children: React.ReactNode }) =>
    tx ? <a href={v.net.txUrl(tx)} target="_blank" rel="noreferrer" className="contents">{children}</a> : <>{children}</>;
  const label = { faucet: "USDC added", deposit: "CD opened", redeem: "CD paid out", break: "CD closed early" } as const;
  const sign = { faucet: "+", deposit: "−", redeem: "+", break: "+" } as const;
  return (
    <section id="activity" aria-labelledby="act-h" className="rounded-3xl border border-line bg-card p-6">
      <h2 id="act-h" className="font-display text-xl font-semibold">{all ? "Transactions" : "Recent activity"}</h2>
      {v.activity.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">Deposits and payouts will show here.</p>
      ) : (
        <ul className="mt-4 space-y-1">
          {v.activity.slice(0, all ? 50 : 6).map((a) => (
            <motion.li key={a.tx ?? a.id} layout initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="rounded-xl hover:bg-paper">
              <Row tx={a.tx}>
              <span className="flex items-center gap-3 px-2 py-2.5">
              {a.bank ? <BankLogo name={a.bank} size={32} /> : <span className="grid h-8 w-8 place-items-center rounded-xl bg-mist text-xs font-semibold text-lime">$</span>}
              <span className="flex-1">
                <span className="block text-sm font-medium">{label[a.kind]}</span>
                <span className="text-xs text-ink-faint">
                  {a.bank ? bankMeta(a.bank).name : v.net.label} · {new Date(a.at * 1000).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                </span>
              </span>
              <span className={`num text-sm font-medium ${sign[a.kind] === "+" ? "text-engrave" : "text-ink"}`}>
                {sign[a.kind]}
                {fmtUsd(a.amount)}
              </span>
              </span>
              </Row>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Dashboard() {
  const [netId, setNetId] = useState(NETWORKS[0].chain.id);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("airdeposits-net-v2"));
      if (NETWORKS.some((n) => n.chain.id === saved && n.deployment)) setNetId(saved);
    } catch {}
  }, []);
  const pickNet = (id: number) => {
    setNetId(id);
    try {
      localStorage.setItem("airdeposits-net-v2", String(id));
    } catch {}
  };
  const net = NETWORKS.find((n) => n.chain.id === netId) ?? NETWORKS[0];
  const v = useVault(net);
  const now = useNow();
  const [sheet, setSheet] = useState(false);
  const [pick, setPick] = useState(0);
  const profile = useProfile();
  const [view, setViewState] = useState<View>("overview");
  const [maturing, setMaturing] = useState<Position | null>(null);
  useEffect(() => {
    const h = location.hash.slice(1) as View;
    if (VIEWS.some(([k]) => k === h)) setViewState(h);
  }, []);
  useEffect(() => {
    if (profile === null) location.replace("/signup");
  }, [profile]);
  const setView = (k: View) => {
    setViewState(k);
    history.replaceState(null, "", k === "overview" ? "/app" : `/app#${k}`);
    window.scrollTo({ top: 0 });
  };
  const [greet, setGreet] = useState({ hello: "Welcome back", date: "" });
  useEffect(() => {
    const h = new Date().getHours();
    setGreet({
      hello: h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening",
      date: new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }),
    });
  }, []);
  const open = (id = pick) => {
    setPick(id);
    setSheet(true);
  };

  if (!profile) return <div className="min-h-screen" />;
  const first = profile.name.split(" ")[0];
  const steps: [string, boolean, View | null][] = [
    ["Verify your identity", true, null],
    ["Add money", v.balance > 0 || (v.history?.length ?? 0) > 0, "add"],
    ["Open your first CD", (v.history?.length ?? 0) > 0, null],
  ];
  const onboarding = v.ready && steps.some(([, done]) => !done);

  return (
    <div className="flex min-h-screen">
      <Sidebar net={net} view={view} onView={setView} />
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/80 backdrop-blur">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-4 lg:px-10">
            <div>
              <p className="font-display text-lg font-semibold">{greet.hello}, {first}</p>
              <p className="text-sm text-ink-faint">{greet.date}</p>
            </div>
            <div className="flex items-center gap-3">
              {LIVE && NETWORKS.length > 1 && <NetworkSwitch net={net} onChange={pickNet} />}
              <WalletPill net={net} />
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-4 pb-3 lg:hidden" aria-label="Sections">
            {VIEWS.map(([k, label]) => (
              <button key={k} onClick={() => setView(k)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm ${view === k ? "bg-lime font-medium text-black" : "text-ink-soft"}`}>{label}</button>
            ))}
          </nav>
        </header>
        <div className="mx-auto max-w-[1200px] space-y-8 px-6 py-8 lg:px-10">
          {v.error && !sheet && (
            <div role="alert" className="flex items-start justify-between gap-4 rounded-2xl border border-warn/30 bg-warn/10 px-5 py-3 text-sm text-warn">
              <span>{v.error}</span>
              <button className="font-medium hover:underline" onClick={v.clearError}>Dismiss</button>
            </div>
          )}
          {view === "overview" && (
            <>
              {onboarding && (
                <section aria-label="Get started" className="rounded-3xl border border-lime/40 bg-engrave-tint p-6">
                  <p className="font-display text-xl font-semibold">Get started</p>
                  <ol className="mt-4 grid gap-3 sm:grid-cols-3">
                    {steps.map(([t, done, go], i) => (
                      <li key={t}>
                        <button disabled={done} onClick={() => (go ? setView(go) : open())} className="flex w-full items-center gap-3 rounded-2xl bg-black/40 p-4 text-left disabled:cursor-default">
                          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-semibold ${done ? "bg-lime text-black" : "border border-line text-ink-soft"}`}>{done ? "✓" : i + 1}</span>
                          <span className={done ? "text-ink-soft line-through" : "font-medium"}>{t}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              <Portfolio v={v} now={now} onOpen={() => open()} onAdd={() => setView("add")} />
              <Rates v={v} onPick={(id) => open(id)} />
              <div className="grid gap-8 min-[1800px]:grid-cols-[1.6fr_1fr]">
                <Positions v={v} now={now} onOpen={() => open()} onMature={setMaturing} />
                <ActivityList v={v} />
              </div>
            </>
          )}
          {view === "add" && <AddMoney v={v} profile={profile} />}
          {view === "cds" && (
            <>
              <Positions v={v} now={now} onOpen={() => open()} onMature={setMaturing} />
              <Rates v={v} onPick={(id) => open(id)} />
            </>
          )}
          {view === "activity" && <ActivityList v={v} all />}
          {view === "documents" && <Documents v={v} />}
          {view === "account" && <AccountPanel profile={profile} v={v} />}
        </div>
      </main>
      <DepositSheet open={sheet} onClose={() => setSheet(false)} v={v} initialProduct={pick} />
      <MaturitySheet p={maturing} v={v} onClose={() => setMaturing(null)} />
    </div>
  );
}

export default function AppPage() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
