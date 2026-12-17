"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { COUNTRIES, newRef, saveProfile, useProfile, type Profile } from "@/lib/profile";

const STEPS = ["Email", "Code", "About you", "Identity", "Ready"];

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm text-ink-soft">{label}</span>
      <div className="mt-2">{children}</div>
      {hint && <span className="mt-2 block text-xs text-ink-faint">{hint}</span>}
    </label>
  );
}
const input = "w-full rounded-2xl border border-line bg-card px-4 py-3.5 text-[17px] outline-none transition-colors placeholder:text-ink-faint focus:border-lime";

export default function SignUp() {
  const router = useRouter();
  const existing = useProfile();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("India");
  const [use, setUse] = useState<Profile["use"]>("personal");
  const [idType, setIdType] = useState("Passport");
  const [checking, setChecking] = useState(0); // 0 idle, 1..3 progress, 4 done
  const [ref] = useState(newRef);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (existing && step === 0) router.replace("/app");
  }, [existing, step, router]);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const codeOk = code.every((c) => /\d/.test(c));
  const aboutOk = name.trim().split(/\s+/).length >= 2;

  const verify = () => {
    setChecking(1);
    [900, 1800, 2700].forEach((t, i) => setTimeout(() => setChecking(i + 2), t));
    setTimeout(() => setStep(4), 3300);
  };

  const finish = () => {
    saveProfile({ email, name: name.trim(), country, use, idType, createdAt: Date.now(), ref });
    router.push("/app");
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-[560px] flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-display text-[19px] font-semibold tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/airdeposits-icon.png" alt="" width={30} height={30} className="rounded-[8px]" />
          Air Deposits
        </Link>
        <span className="text-sm text-ink-faint">Step {step + 1} of {STEPS.length}</span>
      </header>
      <div className="mt-6 flex gap-1.5" aria-hidden="true">
        {STEPS.map((s, i) => <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-lime" : "bg-mist"}`} />)}
      </div>

      <AnimatePresence mode="wait">
        <motion.section key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }} className="flex flex-1 flex-col pt-14">
          {step === 0 && (
            <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (emailOk) setStep(1); }}>
              <h1 className="font-display text-4xl font-semibold tracking-tight">Open your account</h1>
              <p className="mt-3 text-lg text-ink-soft">Earn bank CD rates on your USDC, in an account held in your name.</p>
              <div className="mt-10"><Field label="Email"><input className={input} type="email" autoFocus autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></Field></div>
              <button className="btn-primary mt-auto w-full !py-4" disabled={!emailOk}>Continue</button>
              <p className="mt-4 text-center text-sm text-ink-faint">Already have an account? <Link className="text-lime hover:underline" href="/app">Sign in</Link></p>
            </form>
          )}

          {step === 1 && (
            <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (codeOk) setStep(2); }}>
              <h1 className="font-display text-4xl font-semibold tracking-tight">Check your email</h1>
              <p className="mt-3 text-lg text-ink-soft">Enter the 6-digit code sent to <span className="text-ink">{email}</span>.</p>
              <div className="mt-10 flex gap-2.5">
                {code.map((c, i) => (
                  <input
                    key={i}
                    ref={(el) => { boxes.current[i] = el; }}
                    aria-label={`Digit ${i + 1}`}
                    inputMode="numeric"
                    maxLength={1}
                    autoFocus={i === 0}
                    value={c}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(-1);
                      const next = [...code]; next[i] = d; setCode(next);
                      if (d && i < 5) boxes.current[i + 1]?.focus();
                    }}
                    onKeyDown={(e) => { if (e.key === "Backspace" && !code[i] && i > 0) boxes.current[i - 1]?.focus(); }}
                    className="num h-16 w-full rounded-2xl border border-line bg-card text-center text-2xl font-semibold outline-none focus:border-lime"
                  />
                ))}
              </div>
              <p className="mt-4 rounded-2xl bg-engrave-tint px-4 py-3 text-sm text-lime">Testnet preview: no email is sent. Enter any 6 digits.</p>
              <button className="btn-primary mt-auto w-full !py-4" disabled={!codeOk}>Verify</button>
              <button type="button" className="mt-4 text-sm text-ink-faint hover:text-ink" onClick={() => setStep(0)}>Use a different email</button>
            </form>
          )}

          {step === 2 && (
            <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (aboutOk) setStep(3); }}>
              <h1 className="font-display text-4xl font-semibold tracking-tight">About you</h1>
              <p className="mt-3 text-lg text-ink-soft">Your CDs are opened in this name, so use the name on your ID.</p>
              <div className="mt-10 space-y-6">
                <Field label="Full legal name"><input className={input} autoFocus autoComplete="name" placeholder="First and last name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
                <Field label="Country of residence">
                  <select className={input} value={country} onChange={(e) => setCountry(e.target.value)}>
                    {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <fieldset>
                  <legend className="text-sm text-ink-soft">Account type</legend>
                  <div className="mt-2 grid grid-cols-2 gap-3">
                    {([["personal", "Personal", "Savings in your own name"], ["business", "Business", "Treasury for your company"]] as const).map(([k, t, d]) => (
                      <button type="button" key={k} onClick={() => setUse(k)} aria-pressed={use === k} className={`rounded-2xl border p-4 text-left transition-colors ${use === k ? "border-lime bg-engrave-tint" : "border-line bg-card hover:border-ink-faint"}`}>
                        <span className="block font-medium">{t}</span>
                        <span className="mt-1 block text-sm text-ink-soft">{d}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>
              <button className="btn-primary mt-10 w-full !py-4" disabled={!aboutOk}>Continue</button>
            </form>
          )}

          {step === 3 && (
            <div className="flex flex-1 flex-col">
              <h1 className="font-display text-4xl font-semibold tracking-tight">Verify your identity</h1>
              <p className="mt-3 text-lg text-ink-soft">Banks need to know who owns each CD. This takes about a minute.</p>
              <div className="mt-10 space-y-6">
                <Field label="ID document">
                  <select className={input} value={idType} onChange={(e) => setIdType(e.target.value)} disabled={checking > 0}>
                    {["Passport", "National ID card", "Driving licence"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
                  {["Photo of your ID", "Selfie match", "Sanctions and watchlist check"].map((t, i) => {
                    const state = checking > i + 1 ? "done" : checking === i + 1 ? "run" : "wait";
                    return (
                      <li key={t} className="flex items-center justify-between px-5 py-4">
                        <span className={state === "wait" ? "text-ink-soft" : ""}>{t}</span>
                        {state === "done" ? <span className="text-sm font-medium text-lime">Passed</span> : state === "run" ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-lime" /> : <span className="text-sm text-ink-faint">Pending</span>}
                      </li>
                    );
                  })}
                </ul>
                <p className="rounded-2xl bg-engrave-tint px-4 py-3 text-sm text-lime">Testnet preview: the check is simulated and no documents are uploaded.</p>
              </div>
              <button className="btn-primary mt-auto w-full !py-4" disabled={checking > 0} onClick={verify}>{checking > 0 ? "Checking…" : "Start verification"}</button>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-1 flex-col">
              <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12 }} className="grid h-16 w-16 place-items-center rounded-full bg-lime">
                <svg width="30" height="30" viewBox="0 0 28 28"><path d="M7 14.5l4.5 4.5L21 9.5" fill="none" stroke="#000" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </motion.div>
              <h1 className="mt-8 font-display text-4xl font-semibold tracking-tight">Your account is ready</h1>
              <p className="mt-3 text-lg text-ink-soft">CDs you open are booked in your name at the partner bank.</p>
              <dl className="mt-10 divide-y divide-line rounded-2xl border border-line bg-card">
                {[["Account holder", name.trim()], ["Account reference", ref], ["Country", country], ["Type", use === "personal" ? "Personal" : "Business"], ["Verified with", idType]].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-6 px-5 py-4"><dt className="text-ink-soft">{k}</dt><dd className="num text-right font-medium">{v}</dd></div>
                ))}
              </dl>
              <button className="btn-primary mt-auto w-full !py-4" onClick={finish}>Go to my account</button>
            </div>
          )}
        </motion.section>
      </AnimatePresence>
    </main>
  );
}
