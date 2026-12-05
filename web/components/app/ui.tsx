"use client";

import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useState } from "react";
import { bankMeta } from "@/lib/banks";

export function BankLogo({ name, size = 40 }: { name: string; size?: number }) {
  const b = bankMeta(name);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {b.mark ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.mark} alt="" style={{ height: size * 0.56 }} />
      ) : (
        <span className="font-display font-semibold tracking-tight text-white" style={{ background: b.tint, width: "100%", height: "100%", display: "grid", placeItems: "center", fontSize: size * 0.34 }}>
          {b.short}
        </span>
      )}
    </span>
  );
}

export function Ring({ value, size = 40, stroke = 4, done }: { value: number; size?: number; stroke?: number; done?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#DCE7EE" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={done ? "#13795B" : "#0E2A47"}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dashoffset 600ms cubic-bezier(.22,1,.36,1)" }}
      />
      {done && <path d={`M${size * 0.34} ${size * 0.52} l${size * 0.11} ${size * 0.11} l${size * 0.2} -${size * 0.22}`} fill="none" stroke="#13795B" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export function Avatar({ seed, size = 28 }: { seed: string; size?: number }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = h % 360;
  return <span className="inline-block rounded-full" style={{ width: size, height: size, background: `conic-gradient(from ${a}deg, hsl(${a} 55% 45%), hsl(${(a + 90) % 360} 60% 60%), hsl(${(a + 200) % 360} 50% 40%), hsl(${a} 55% 45%))` }} />;
}

export const Icon = {
  overview: <path d="M3 12h7V3H3v9zm0 9h7v-6H3v6zm11 0h7v-9h-7v9zm0-18v6h7V3h-7z" />,
  deposits: <path d="M4 7h16M4 7l2-3h12l2 3M4 7v12h16V7M9 12h6" />,
  rates: <path d="M4 19 10 13l4 4 6-8M14 9h6v6" />,
  activity: <path d="M3 12h4l3 7 4-14 3 7h4" />,
  docs: <path d="M7 3h7l5 5v13H7V3zm7 0v5h5M10 13h6M10 17h6" />,
  help: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5v.01M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6" />,
};

export function Svg({ d, size = 20 }: { d: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

// ---------- toasts ----------
type Toast = { id: number; title: string; body?: string };
const ToastCtx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { ...t, id }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-6 top-20 z-[60] flex w-[340px] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              className="pointer-events-auto flex gap-3 rounded-2xl border border-line bg-white p-4 shadow-[0_20px_50px_-20px_rgba(14,42,71,.45)]"
            >
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-engrave-tint text-engrave">
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span>
                <span className="block text-sm font-medium">{t.title}</span>
                {t.body && <span className="mt-0.5 block text-sm text-ink-soft">{t.body}</span>}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
