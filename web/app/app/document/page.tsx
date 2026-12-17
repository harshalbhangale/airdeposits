"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NETWORKS, fmtUsd } from "@/lib/config";
import { useVault, type Position } from "@/lib/useVault";
import { useProfile } from "@/lib/profile";
import { bankMeta } from "@/lib/banks";
import { useStellarWallet } from "@/lib/stellarWallet";
import { payoutOf } from "@/components/app/Flow";

const d = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
const term = (p: Position) => {
  const days = Math.round((p.maturity - p.start) / 86_400);
  return days >= 365 ? `${Math.round(days / 365)} year` : `${Math.round(days / 30)} months`;
};

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-6 border-b border-neutral-200 py-2.5 text-[15px]">
      <dt className="text-neutral-500">{k}</dt>
      <dd className="num text-right font-medium">{v}</dd>
    </div>
  );
}

export default function DocumentPage() {
  const profile = useProfile();
  const w = useStellarWallet();
  const v = useVault(NETWORKS[0]);
  const [q, setQ] = useState<{ id?: number; statement?: boolean }>({});
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    setQ({ id: u.get("id") ? Number(u.get("id")) : undefined, statement: u.has("statement") });
  }, []);
  useEffect(() => {
    if (profile === null) location.replace("/signup");
  }, [profile]);
  if (!profile) return null;
  const p = (v.history ?? v.positions).find((x) => x.id === q.id);
  const issued = new Date().toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

  return (
    <main className="min-h-screen px-4 py-8 print:p-0">
      <div className="mx-auto mb-6 flex max-w-[780px] items-center justify-between print:hidden">
        <Link href="/app#documents" className="text-ink-soft hover:text-ink">← Documents</Link>
        <button className="btn-primary !py-2.5" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <article className="mx-auto max-w-[780px] rounded-2xl bg-white p-10 text-neutral-900 print:rounded-none print:p-0">
        <header className="flex items-start justify-between border-b-2 border-neutral-900 pb-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/airdeposits-icon.png" alt="" width={40} height={40} className="rounded-lg" />
            <div>
              <p className="font-display text-xl font-semibold">Air Deposits</p>
              <p className="text-sm text-neutral-500">Testnet preview</p>
            </div>
          </div>
          <div className="text-right text-sm text-neutral-500">
            <p>Issued {issued}</p>
            <p>Account {profile.ref}</p>
          </div>
        </header>

        {!w.address || !v.ready ? (
          <p className="py-16 text-center text-neutral-500">{w.address ? "Loading…" : "Connect your Stellar wallet in the app to view this document."}</p>
        ) : q.statement ? (
          <>
            <h1 className="mt-8 font-display text-3xl font-semibold">Account statement</h1>
            <p className="mt-1 text-neutral-500">{profile.name} · {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
            <dl className="mt-6">
              <Row k="Cash balance" v={`${fmtUsd(v.balance)} USDC`} />
              <Row k="In CDs" v={`${fmtUsd(v.positions.reduce((a, x) => a + x.principal, 0))} USDC`} />
              <Row k="Open CDs" v={v.positions.length} />
            </dl>
            <h2 className="mt-8 font-semibold">Transactions</h2>
            <table className="mt-3 w-full text-left text-sm">
              <thead className="text-neutral-500"><tr className="border-b border-neutral-300"><th className="py-2 font-normal">Date</th><th className="py-2 font-normal">Description</th><th className="py-2 text-right font-normal">Amount</th></tr></thead>
              <tbody className="num">
                {v.activity.map((a) => (
                  <tr key={a.id} className="border-b border-neutral-200">
                    <td className="py-2.5">{d(a.at)}</td>
                    <td className="py-2.5">{{ faucet: "Deposit (test USDC)", deposit: `CD opened${a.bank ? `, ${bankMeta(a.bank).name}` : ""}`, redeem: `CD payout${a.bank ? `, ${bankMeta(a.bank).name}` : ""}`, break: "CD closed early" }[a.kind]}</td>
                    <td className="py-2.5 text-right">{a.kind === "deposit" ? "−" : "+"}{fmtUsd(a.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : !p ? (
          <p className="py-16 text-center text-neutral-500">This CD isn&rsquo;t in your account.</p>
        ) : (
          <>
            <h1 className="mt-8 font-display text-3xl font-semibold">Certificate of Deposit confirmation</h1>
            <p className="mt-1 text-neutral-500">Confirmation #{p.id} · {p.closed ? "Closed" : Date.now() / 1000 >= p.maturity ? "Matured" : "Active"}</p>
            <dl className="mt-6">
              <Row k="Account holder" v={profile.name} />
              <Row k="Bank" v={`${bankMeta(p.bank).name}, ${bankMeta(p.bank).location}`} />
              <Row k="Principal" v={`${fmtUsd(p.principal)} USDC`} />
              <Row k="Fixed rate" v={`${(p.apyBps / 100).toFixed(2)}% APY`} />
              <Row k="Term" v={term(p)} />
              <Row k="Opened" v={d(p.start)} />
              <Row k="Matures" v={d(p.maturity)} />
              <Row k="Interest at maturity" v={`${fmtUsd(payoutOf(p) - p.principal)} USDC`} />
              <Row k="Payout at maturity" v={`${fmtUsd(payoutOf(p))} USDC`} />
              <Row k="Onchain receipt" v={<>#{p.id} on Stellar · <a className="underline" href={v.net.vaultUrl} target="_blank" rel="noreferrer">vault contract</a></>} />
              <Row k="Wallet" v={<span className="break-all">{w.address}</span>} />
            </dl>
          </>
        )}
        <p className="mt-10 border-t border-neutral-200 pt-4 text-xs leading-relaxed text-neutral-500">
          Testnet document generated by the Air Deposits preview. It is not a record from a bank and has no legal or tax effect. Amounts are in test USDC on Stellar testnet.
        </p>
      </article>
    </main>
  );
}
