"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Guilloche } from "./Guilloche";
import { fmtUsd, interest } from "@/lib/config";

const TERMS = [
  { label: "3 months", days: 90, apyBps: 390 },
  { label: "6 months", days: 180, apyBps: 440 },
  { label: "12 months", days: 365, apyBps: 480 },
];

// Slider is logarithmic so $1k and $1M are both easy to reach.
const MIN = 1_000;
const MAX = 1_000_000;
const toAmount = (v: number) => Math.round(MIN * Math.pow(MAX / MIN, v / 1000) / 100) * 100;
const toSlider = (a: number) => Math.round((Math.log(a / MIN) / Math.log(MAX / MIN)) * 1000);

export function Certificate() {
  const [amount, setAmount] = useState(250_000);
  const [termIdx, setTermIdx] = useState(2);
  const term = TERMS[termIdx];
  const total = interest(amount, term.apyBps, term.days);
  const perSecond = useMemo(() => (amount * term.apyBps) / 10_000 / (365 * 86_400), [amount, term]);

  // The one live element on the page: interest ticking up in real time.
  const [earned, setEarned] = useState(0);
  const startRef = useRef<number>(0);
  useEffect(() => {
    startRef.current = performance.now();
    setEarned(0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let raf = 0;
    const tick = () => {
      setEarned(((performance.now() - startRef.current) / 1000) * perSecond);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [perSecond]);

  const maturity = new Date(Date.now() + term.days * 86_400_000).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-line bg-white p-7 shadow-[0_30px_80px_-40px_rgba(14,42,71,0.45)] sm:p-9">
      <Guilloche className="pointer-events-none absolute -right-48 -top-48 h-[520px] w-[520px] text-engrave opacity-70" />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-lg font-semibold">Deposit certificate</p>
            <p className="text-sm text-ink-faint">Fixed rate, held in your name</p>
          </div>
          <span className="rounded-full border border-engrave/30 bg-engrave-tint px-3 py-1 text-xs font-medium text-engrave-deep">
            Funded with USDC
          </span>
        </div>

        <label htmlFor="amount" className="mt-8 block text-sm text-ink-soft">You deposit</label>
        <p className="num font-display text-[44px] font-semibold leading-none tracking-tight sm:text-[52px]">{fmtUsd(amount, 0)}</p>
        <input
          id="amount"
          type="range"
          min={0}
          max={1000}
          value={toSlider(amount)}
          onChange={(e) => setAmount(toAmount(Number(e.target.value)))}
          className="mt-5 w-full"
          aria-valuetext={fmtUsd(amount, 0)}
        />

        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Term">
          {TERMS.map((t, i) => (
            <button key={t.days} className="chip" aria-pressed={i === termIdx} onClick={() => setTermIdx(i)}>
              {t.label} · {(t.apyBps / 100).toFixed(2)}%
            </button>
          ))}
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-dashed border-line pt-6">
          <div>
            <dt className="text-sm text-ink-faint">Interest at maturity</dt>
            <dd className="num mt-1 font-display text-2xl font-semibold text-engrave">+{fmtUsd(total)}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-faint">Back in your wallet</dt>
            <dd className="num mt-1 font-display text-2xl font-semibold">{maturity}</dd>
          </div>
          <div className="col-span-2 flex items-baseline justify-between rounded-2xl bg-paper px-4 py-3">
            <dt className="text-sm text-ink-soft">Earned since you opened this page</dt>
            <dd className="num font-medium text-engrave-deep" aria-live="off">{fmtUsd(earned, 5)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
