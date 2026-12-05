"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { Product, Vault } from "@/lib/useVault";
import { fmtUsd, interest } from "@/lib/config";
import type { NetInfo } from "@/lib/config";
import { bankMeta } from "@/lib/banks";
import { BankLogo, useToast } from "./ui";

const termLabel = (d: number) => (d >= 365 ? `${Math.round(d / 365)} year` : `${Math.round(d / 30)} months`);
const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

export function DepositSheet({ open, onClose, v, initialProduct }: { open: boolean; onClose: () => void; v: Vault; initialProduct: number }) {
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [pid, setPid] = useState(initialProduct);
  const [amount, setAmount] = useState("5000");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setPid(initialProduct);
      setStep(0);
      setDone(false);
    }
  }, [open, initialProduct]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const p: Product | undefined = v.products[pid];
  const amt = Number(amount) || 0;
  const earn = p ? interest(amt, p.apyBps, p.termDays) : 0;
  const maturity = p ? Math.floor(Date.now() / 1000) + p.termDays * 86_400 : 0;
  const tooMuch = amt > v.balance;
  const busy = v.busy === "deposit" || v.busy === "approve";

  const confirm = async () => {
    if (!p) return;
    if ((await v.deposit(pid, amt)) === false) return;
    setDone(true);
    toast({ title: "CD opened", body: `${fmtUsd(amt)} at ${bankMeta(p.bank).name}, ${(p.apyBps / 100).toFixed(2)}% for ${termLabel(p.termDays)}` });
  };

  const steps = ["Bank & term", "Amount", "Review"];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Open a CD"
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[480px] flex-col bg-white shadow-[-30px_0_80px_-40px_rgba(14,42,71,.5)]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
          >
            <header className="flex items-center justify-between border-b border-line px-7 py-5">
              <h2 className="font-display text-xl font-semibold">{done ? "Your CD is open" : "Open a CD"}</h2>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-paper hover:text-ink" aria-label="Close">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            </header>

            {!done && (
              <ol className="flex gap-2 px-7 pt-5">
                {steps.map((s, i) => (
                  <li key={s} className="flex-1">
                    <div className={`h-1 rounded-full transition-colors ${i <= step ? "bg-ink" : "bg-mist"}`} />
                    <span className={`mt-2 block text-xs ${i === step ? "font-medium text-ink" : "text-ink-faint"}`}>{s}</span>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex-1 overflow-y-auto px-7 py-6">
              {done && p ? (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12 }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-engrave-tint">
                    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 14.5l4.5 4.5L21 9.5" fill="none" stroke="#13795B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" strokeDashoffset="24" style={{ animation: "draw 450ms 150ms forwards cubic-bezier(.22,1,.36,1)" }} /></svg>
                  </motion.div>
                  <p className="mt-5 text-center text-ink-soft">Booked in your name. Your receipt is in your wallet.</p>
                  <Receipt bank={p.bank} amount={amt} apy={p.apyBps} term={p.termDays} maturity={maturity} net={v.net} />
                </motion.div>
              ) : step === 0 ? (
                <div className="space-y-2.5">
                  {v.products.map((x) => (
                    <button
                      key={x.id}
                      onClick={() => setPid(x.id)}
                      className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${pid === x.id ? "border-ink bg-paper shadow-[0_0_0_3px_rgba(14,42,71,.06)]" : "border-line hover:border-ink-faint"}`}
                    >
                      <BankLogo name={x.bank} size={44} />
                      <span className="flex-1">
                        <span className="block font-medium">{bankMeta(x.bank).name}</span>
                        <span className="text-sm text-ink-faint">{termLabel(x.termDays)} · min {fmtUsd(x.minAmount, 0)}</span>
                      </span>
                      <span className="num font-display text-xl font-semibold text-engrave">{(x.apyBps / 100).toFixed(2)}%</span>
                    </button>
                  ))}
                </div>
              ) : step === 1 && p ? (
                <div>
                  <div className="flex items-center gap-3 rounded-2xl bg-paper p-4">
                    <BankLogo name={p.bank} size={36} />
                    <span className="flex-1 text-sm"><span className="font-medium">{bankMeta(p.bank).name}</span> · {termLabel(p.termDays)}</span>
                    <span className="num font-display font-semibold text-engrave">{(p.apyBps / 100).toFixed(2)}%</span>
                  </div>
                  <label htmlFor="sheet-amt" className="mt-6 block text-sm text-ink-soft">Amount</label>
                  <div className={`mt-2 flex items-center rounded-2xl border px-5 transition-colors focus-within:border-ink ${tooMuch ? "border-warn" : "border-line"}`}>
                    <span className="font-display text-3xl text-ink-faint">$</span>
                    <input id="sheet-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} className="num w-full bg-transparent px-2 py-4 font-display text-4xl font-semibold outline-none" />
                    <span className="text-ink-faint">USDC</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className={tooMuch ? "text-warn" : "text-ink-faint"}>{tooMuch ? "More than your wallet balance" : `Available ${fmtUsd(v.balance)}`}</span>
                    <span className="flex gap-1.5">
                      {[0.25, 0.5, 1].map((f) => (
                        <button key={f} className="rounded-full border border-line px-3 py-1 text-ink-soft hover:border-ink hover:text-ink" onClick={() => setAmount(String(Math.floor(v.balance * f)))}>
                          {f === 1 ? "Max" : `${f * 100}%`}
                        </button>
                      ))}
                    </span>
                  </div>
                  <div className="mt-8 rounded-2xl border border-dashed border-line p-5">
                    <p className="text-sm text-ink-faint">You earn</p>
                    <p className="num mt-1 font-display text-3xl font-semibold text-engrave">+{fmtUsd(earn)}</p>
                    <p className="mt-1 text-sm text-ink-soft">Paid with your principal on {fmtDate(maturity)}</p>
                  </div>
                </div>
              ) : p ? (
                <div>
                  <Receipt bank={p.bank} amount={amt} apy={p.apyBps} term={p.termDays} maturity={maturity} net={v.net} />
                  <ul className="mt-6 space-y-3 text-sm text-ink-soft">
                    <li className="flex gap-3"><Dot />Your USDC is converted 1:1 and held in an account in your name.</li>
                    <li className="flex gap-3"><Dot />A receipt for this CD is minted to your wallet on {v.net.label}.</li>
                    <li className="flex gap-3"><Dot />Withdraw early any time; interest for this CD is then forfeited.</li>
                  </ul>
                  {v.error && <p className="mt-5 rounded-xl bg-warn/10 px-4 py-3 text-sm text-warn" role="alert">{v.error}</p>}
                </div>
              ) : null}
            </div>

            <footer className="border-t border-line px-7 py-5">
              {done ? (
                <button className="btn-primary w-full !py-4" onClick={onClose}>Done</button>
              ) : (
                <div className="flex gap-3">
                  {step > 0 && <button className="btn-quiet !py-4" onClick={() => setStep(step - 1)}>Back</button>}
                  {step < 2 ? (
                    <button className="btn-primary flex-1 !py-4" disabled={!p || (step === 1 && (amt <= 0 || tooMuch || amt < (p?.minAmount ?? 0)))} onClick={() => setStep(step + 1)}>
                      Continue
                    </button>
                  ) : (
                    <button className="btn-primary flex-1 !py-4" disabled={busy} onClick={confirm}>
                      {busy ? (
                        <span className="flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Confirming in wallet…</span>
                      ) : (
                        `Open CD for ${fmtUsd(amt, 0)}`
                      )}
                    </button>
                  )}
                </div>
              )}
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

const Dot = () => <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-engrave" />;

function Receipt({ bank, amount, apy, term, maturity , net }: { bank: string; amount: number; apy: number; term: number; maturity: number; net: NetInfo }) {
  return (
    <div className="relative mt-6 overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-white to-paper p-6">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border-[18px] border-engrave/5" />
      <div className="flex items-center gap-3">
        <BankLogo name={bank} size={36} />
        <div>
          <p className="text-sm font-medium">{bankMeta(bank).name}</p>
          <p className="text-xs text-ink-faint">Certificate of deposit · {termLabel(term)}</p>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-y-4 text-sm">
        <dt className="text-ink-faint">Principal</dt><dd className="num text-right font-medium">{fmtUsd(amount)}</dd>
        <dt className="text-ink-faint">Rate</dt><dd className="num text-right font-medium">{(apy / 100).toFixed(2)}% fixed</dd>
        <dt className="text-ink-faint">Interest</dt><dd className="num text-right font-medium text-engrave">+{fmtUsd(interest(amount, apy, term))}</dd>
        <dt className="text-ink-faint">Matures</dt><dd className="num text-right font-medium">{fmtDate(maturity)}</dd>
      </dl>
      <div className="mt-5 flex items-center justify-between border-t border-dashed border-line pt-4 text-xs text-ink-faint">
        <span>Held in your name</span>
        <span className="flex items-center gap-1.5">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={net.logo} alt="" className="h-3.5 w-auto" />Receipt on {net.label}</span>
      </div>
    </div>
  );
}
