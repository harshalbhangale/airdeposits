import "@fontsource-variable/inter-tight";
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";

// 124 BPM grid (music trimmed so beat 0 = frame 0; the drop lands on beat 16).
export const B = (60 / 124.018) * 30;
export const bf = (n: number) => Math.round(n * B);
export const RH_TOTAL = bf(96);

const K = {
  bg: "#000000",
  card: "#121212",
  card2: "#1B1B1B",
  line: "#2A2A2A",
  lime: "#CCFF00",
  white: "#FFFFFF",
  mute: "#8C8C8C",
  dim: "#5A5A5A",
};
const FONT = '"Inter Tight Variable", system-ui, sans-serif';
const ex = Easing.bezier(0.16, 1, 0.3, 1);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const io = (f: number, a: number, b: number, o0 = 0, o1 = 1, e = ex) => interpolate(f, [a, b], [o0, o1], { ...cl, easing: e });
const usd = (v: number, d = 2) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const rand = (s: number) => {
  let t = (s + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Masked line reveal: text slides up out of a clipped box.
const Rise: React.FC<{ f: number; at: number; out?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ f, at, out, children, style }) => {
  const y = io(f, at, at + 14, 105, 0) + (out !== undefined ? io(f, out, out + 10, 0, -105, Easing.in(Easing.cubic)) : 0);
  return (
    <div style={{ overflow: "hidden", paddingBottom: "0.08em", ...style }}>
      <div style={{ transform: `translateY(${y}%)` }}>{children}</div>
    </div>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ backgroundImage: `url(${staticFile("grain.png")})`, opacity: 0.035, mixBlendMode: "screen", backgroundPosition: `${(f * 37) % 300}px ${(f * 53) % 300}px` }} />;
};

const Check: React.FC<{ size?: number; color?: string; stroke?: string; p?: number }> = ({ size = 28, color = K.lime, stroke = "#000", p = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28">
    <circle cx="14" cy="14" r={14 * Math.min(1, p * 1.6)} fill={color} />
    <path d="M8 14.5l4 4 8-9" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset={20 * (1 - Math.max(0, Math.min(1, p * 2 - 0.6)))} />
  </svg>
);

// ---------- Phone ----------
const PW = 430, PH = 900;
const Phone: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ position: "absolute", width: PW, height: PH, borderRadius: 64, background: "#0A0A0A", boxShadow: `0 0 0 2px #2C2C2C, 0 0 0 11px #0D0D0D, 0 0 0 12px #333, 0 60px 140px -30px rgba(204,255,0,.18)`, overflow: "hidden", ...style }}>
    <div style={{ position: "absolute", inset: 0, background: K.bg }}>{children}</div>
    {/* status bar */}
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 34px 0 40px", fontFamily: FONT, fontWeight: 600, fontSize: 17, color: K.white, zIndex: 5 }}>
      <span>9:41</span>
      <span style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
        {[6, 9, 12, 15].map((h) => <span key={h} style={{ width: 4, height: h, background: K.white, borderRadius: 1 }} />)}
        <span style={{ marginLeft: 6, width: 26, height: 13, border: "1.5px solid #fff", borderRadius: 4, padding: 1.5, display: "flex" }}><span style={{ flex: 1, background: K.white, borderRadius: 1.5 }} /></span>
      </span>
    </div>
    <div style={{ position: "absolute", top: 12, left: "50%", marginLeft: -62, width: 124, height: 36, borderRadius: 20, background: "#000", zIndex: 6 }} />
    <div style={{ position: "absolute", bottom: 10, left: "50%", marginLeft: -70, width: 140, height: 5, borderRadius: 3, background: "#fff", opacity: 0.85, zIndex: 6 }} />
  </div>
);

const Tap: React.FC<{ f: number; at: number; x: number; y: number }> = ({ f, at, x, y }) => {
  const a = io(f, at - 6, at, 0, 1) * io(f, at + 6, at + 14, 1, 0);
  const r = io(f, at, at + 14, 0, 1);
  return (
    <div style={{ position: "absolute", left: x - 24, top: y - 24, width: 48, height: 48, pointerEvents: "none", zIndex: 9 }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 99, background: "rgba(255,255,255,.55)", opacity: a, transform: `scale(${1 - 0.15 * io(f, at - 2, at + 2)})` }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: 99, border: "2px solid rgba(255,255,255,.8)", opacity: (1 - r) * (f >= at ? 1 : 0), transform: `scale(${1 + r * 1.4})` }} />
    </div>
  );
};

const AppHeader: React.FC<{ title: string; back?: boolean }> = ({ title, back }) => (
  <div style={{ position: "absolute", top: 70, left: 28, right: 28, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT, color: K.white }}>
    {back && <svg width="22" height="22" viewBox="0 0 22 22"><path d="M14 4l-7 7 7 7" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    <span style={{ fontWeight: 600, fontSize: 19 }}>{title}</span>
  </div>
);

// Step 1: choose a CD
const OFFERS = [
  ["12-month CD", "5.10%"],
  ["12-month CD", "4.80%"],
  ["6-month CD", "4.55%"],
  ["3-month CD", "4.20%"],
] as const;
const ScreenPick: React.FC<{ f: number }> = ({ f }) => {
  const chip = f >= bf(1.5) ? 2 : 1;
  const sel = f >= bf(4);
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, color: K.white }}>
      <AppHeader title="Open a CD" back />
      <div style={{ position: "absolute", top: 128, left: 28, fontSize: 38, fontWeight: 700, letterSpacing: -1.2, lineHeight: 1.05 }}>Choose your term</div>
      <div style={{ position: "absolute", top: 196, left: 28, display: "flex", gap: 10 }}>
        {["3M", "6M", "12M", "All"].map((c, i) => (
          <span key={c} style={{ padding: "9px 18px", borderRadius: 99, fontSize: 16, fontWeight: 600, background: i === chip ? K.lime : "transparent", color: i === chip ? "#000" : K.white, border: `1.5px solid ${i === chip ? K.lime : K.line}` }}>{c}</span>
        ))}
      </div>
      <div style={{ position: "absolute", top: 262, left: 20, right: 20 }}>
        {OFFERS.map(([t, r], i) => {
          const on = i === 0 && sel;
          const ap = io(f, 4 + i * 4, 18 + i * 4);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, padding: "18px 16px", marginBottom: 10, borderRadius: 20, background: on ? "rgba(204,255,0,.08)" : K.card, border: `1.5px solid ${on ? K.lime : "transparent"}`, opacity: ap, transform: `translateY(${(1 - ap) * 30}px)` }}>
              <div style={{ width: 46, height: 46, borderRadius: 14, background: K.card2, display: "grid", placeItems: "center" }}>
                <svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 9.5L12 4l9 5.5M5 10v8M9.6 10v8M14.4 10v8M19 10v8M3 20.5h18" stroke={on ? K.lime : "#fff"} strokeWidth="1.8" fill="none" strokeLinecap="round" /></svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 19, fontWeight: 600 }}>{t}</div>
                <div style={{ fontSize: 14, color: K.mute, marginTop: 3 }}>US partner bank · from $10</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: on || i === 0 ? K.lime : K.white, fontVariantNumeric: "tabular-nums" }}>{r}</div>
                <div style={{ fontSize: 13, color: K.mute }}>APY</div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", bottom: 46, left: 24, right: 24, height: 62, borderRadius: 99, background: sel ? K.lime : K.card2, color: sel ? "#000" : K.dim, display: "grid", placeItems: "center", fontSize: 19, fontWeight: 700 }}>Continue</div>
      <Tap f={f} at={bf(4)} x={330} y={306} />
      <Tap f={f} at={bf(6.2)} x={215} y={PH - 77} />
    </div>
  );
};

// Step 2: deposit amount + swipe
const ScreenDeposit: React.FC<{ f: number }> = ({ f }) => {
  const digits = ["2", ",5", "0", "0"];
  const n = Math.min(4, Math.floor(f / (B / 2)) + (f >= 2 ? 1 : 0));
  const typed = "$" + digits.slice(0, n).join("");
  const swipe = io(f, bf(4), bf(5.2), 0, 1, Easing.bezier(0.6, 0, 0.2, 1));
  const done = f >= bf(5.4);
  const dp = io(f, bf(5.4), bf(6.2));
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, color: K.white }}>
      <AppHeader title="12-month CD · 5.10% APY" back />
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", opacity: 1 - dp }}>
        <div style={{ fontSize: 16, color: K.mute, fontWeight: 500 }}>Amount</div>
        <div style={{ fontSize: 92, fontWeight: 700, letterSpacing: -3.5, marginTop: 8, fontVariantNumeric: "tabular-nums" }}>
          {typed}
          <span style={{ display: "inline-block", width: 4, height: 76, background: K.lime, marginLeft: 6, verticalAlign: -8, opacity: Math.floor(f / 8) % 2 ? 0.2 : 1 }} />
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 16, padding: "8px 16px", borderRadius: 99, background: K.card, fontSize: 16, fontWeight: 600 }}>
          <span style={{ width: 22, height: 22, borderRadius: 99, background: "#2775CA", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800 }}>$</span>
          USDC · Balance 10,000.00
        </div>
      </div>
      <div style={{ position: "absolute", top: 450, left: 24, right: 24, borderRadius: 22, background: K.card, padding: "8px 20px", opacity: (1 - dp) * io(f, bf(2.5), bf(3.5)) }}>
        {[["You earn", "+127.50 USDC", true], ["Matures", "17 Dec 2027", false], ["Held in", "Your name", false]].map(([a, b, l]) => (
          <div key={a as string} style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", borderBottom: a === "Held in" ? "none" : `1px solid ${K.line}`, fontSize: 17 }}>
            <span style={{ color: K.mute }}>{a}</span>
            <span style={{ fontWeight: 600, color: l ? K.lime : K.white, fontVariantNumeric: "tabular-nums" }}>{b}</span>
          </div>
        ))}
      </div>
      {/* swipe */}
      <div style={{ position: "absolute", bottom: 46, left: 24, right: 24, height: 70, borderRadius: 99, background: K.card2, overflow: "hidden", opacity: 1 - dp }}>
        <div style={{ position: "absolute", inset: 0, width: `${(70 + swipe * (PW - 48 - 70)) / (PW - 48) * 100}%`, background: K.lime, borderRadius: 99 }} />
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 18, fontWeight: 700, color: swipe > 0.5 ? "#000" : K.mute }}>Swipe to deposit</div>
        <div style={{ position: "absolute", top: 5, left: 5 + swipe * (PW - 48 - 70), width: 60, height: 60, borderRadius: 99, background: "#000", display: "grid", placeItems: "center" }}>
          <svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6" stroke={K.lime} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
      <Tap f={f} at={bf(4)} x={59 + swipe * (PW - 118)} y={PH - 81} />
      {done && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22, opacity: dp }}>
          <div style={{ transform: `scale(${0.6 + 0.4 * dp})` }}><Check size={110} p={dp} /></div>
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1.2 }}>Deposited</div>
          <div style={{ fontSize: 22, color: K.mute, fontVariantNumeric: "tabular-nums" }}>2,500.00 USDC · settled</div>
        </div>
      )}
    </div>
  );
};

// Step 3: the certificate
const ScreenCert: React.FC<{ f: number }> = ({ f }) => {
  const up = io(f, 0, 18);
  const stamp = io(f, bf(4.5), bf(4.5) + 10, 0, 1, Easing.bezier(0.3, 1.6, 0.5, 1));
  const rows: [string, string][] = [
    ["Account holder", "You"],
    ["Principal", "2,500.00 USDC"],
    ["Rate", "5.10% APY"],
    ["Term", "12 months"],
    ["Matures", "17 Dec 2027"],
  ];
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, color: K.white }}>
      <AppHeader title="Your CD" back />
      <div style={{ position: "absolute", top: 128, left: 20, right: 20, borderRadius: 28, padding: "26px 24px 22px", background: "linear-gradient(160deg,#1A1F0A 0%,#111 45%,#0D0D0D 100%)", border: `1.5px solid rgba(204,255,0,.45)`, transform: `translateY(${(1 - up) * 120}px) rotateX(${(1 - up) * 25}deg)`, opacity: up, transformOrigin: "50% 100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 14, color: K.lime, fontWeight: 600, letterSpacing: 0.4 }}>Certificate of Deposit</div>
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.8, marginTop: 6 }}>2,500.00 USDC</div>
          </div>
          <Img src={staticFile("airdeposits-icon.png")} style={{ width: 44, height: 44, borderRadius: 12, boxShadow: "0 0 0 1px #333" }} />
        </div>
        <div style={{ marginTop: 18 }}>
          {rows.map(([a, b], i) => {
            const p = io(f, bf(1) + i * (B / 2), bf(1) + i * (B / 2) + 12);
            return (
              <div key={a} style={{ display: "flex", justifyContent: "space-between", padding: "13px 0", borderTop: `1px solid ${K.line}`, fontSize: 17, opacity: p, transform: `translateX(${(1 - p) * 20}px)` }}>
                <span style={{ color: K.mute }}>{a}</span>
                <span style={{ fontWeight: 600, color: i === 0 ? K.lime : K.white, fontVariantNumeric: "tabular-nums" }}>{b}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", top: 600, left: 20, right: 20, borderRadius: 22, padding: "18px 20px", background: K.card, display: "flex", alignItems: "center", gap: 14, opacity: io(f, bf(3.5), bf(4.2)), transform: `translateY(${(1 - io(f, bf(3.5), bf(4.2))) * 20}px)` }}>
        <span style={{ position: "relative", width: 12, height: 12 }}>
          <span style={{ position: "absolute", inset: 0, borderRadius: 99, background: K.lime }} />
          <span style={{ position: "absolute", inset: -6, borderRadius: 99, border: `2px solid ${K.lime}`, opacity: 1 - ((f % 30) / 30), transform: `scale(${0.5 + (f % 30) / 30})` }} />
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 17, fontWeight: 600 }}>Onchain receipt #0042</div>
          <div style={{ fontSize: 14, color: K.mute, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>0x7a3f…91c2 · verifiable by anyone</div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 410, right: 38, width: 112, height: 112, borderRadius: 99, border: `3px solid ${K.lime}`, color: K.lime, display: "grid", placeItems: "center", fontSize: 20, fontWeight: 800, letterSpacing: 0.5, transform: `rotate(-14deg) scale(${1.8 - 0.8 * stamp})`, opacity: stamp, textAlign: "center", lineHeight: 1.05 }}>
        Booked<br />in your<br />name
      </div>
    </div>
  );
};

// Step 4 & 5: balance chart, then payout
const N = 140;
const PTS = Array.from({ length: N + 1 }, (_, i) => {
  const t = i / N;
  return 2500 + 127.5 * t + (rand(i * 7) - 0.5) * 2.2 * Math.sin(t * Math.PI);
});
const ScreenEarn: React.FC<{ f: number; payout: number }> = ({ f, payout }) => {
  const g = io(f, 4, bf(7.4), 0, 1, Easing.bezier(0.45, 0, 0.25, 1));
  const idx = Math.max(1, Math.round(g * N));
  const val = g >= 1 ? 2627.5 : PTS[idx];
  const W = PW - 40, H = 230;
  const x = (i: number) => (i / N) * W;
  const y = (v: number) => H - ((v - 2496) / (2632 - 2496)) * H;
  const d = PTS.slice(0, idx + 1).map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const earned = val - 2500;
  const month = Math.min(12, Math.round(g * 12));
  const note = io(payout, 2, 16) * io(payout, bf(3.2), bf(3.2) + 12, 1, 0, Easing.in(Easing.cubic));
  const wal = io(payout, bf(3), bf(4.6), 0, 1, Easing.bezier(0.45, 0, 0.25, 1));
  const paid = payout > 0;
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: FONT, color: K.white }}>
      <div style={{ position: "absolute", top: 74, left: 28, right: 28, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontWeight: 600, fontSize: 19 }}>{paid ? "Wallet" : "Your CD"}</span>
        <Img src={staticFile("airdeposits-icon.png")} style={{ width: 34, height: 34, borderRadius: 10, boxShadow: "0 0 0 1px #333" }} />
      </div>
      {!paid || wal < 0.01 ? (
        <div style={{ position: "absolute", top: 126, left: 28 }}>
          <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: -2.4, fontVariantNumeric: "tabular-nums" }}>${usd(val)}</div>
          <div style={{ fontSize: 19, fontWeight: 600, color: K.lime, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>+${usd(earned)} earned · Month {month} of 12</div>
        </div>
      ) : (
        <div style={{ position: "absolute", top: 126, left: 28 }}>
          <div style={{ fontSize: 60, fontWeight: 700, letterSpacing: -2.4, fontVariantNumeric: "tabular-nums" }}>{usd(7500 + 2627.5 * wal)}</div>
          <div style={{ fontSize: 19, fontWeight: 600, color: K.lime, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>USDC · +2,627.50 from your CD</div>
        </div>
      )}
      <svg width={W} height={H + 20} style={{ position: "absolute", top: 260, left: 20, overflow: "visible", opacity: paid ? 1 - wal * 0.75 : 1 }}>
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={K.lime} stopOpacity=".22" /><stop offset="1" stopColor={K.lime} stopOpacity="0" /></linearGradient>
        </defs>
        <line x1="0" x2={W} y1={y(2500)} y2={y(2500)} stroke="#333" strokeDasharray="2 6" strokeWidth="2" />
        <path d={`${d} L${x(idx)},${H} L0,${H} Z`} fill="url(#fill)" />
        <path d={d} stroke={K.lime} strokeWidth="3.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(idx)} cy={y(PTS[idx])} r="7" fill={K.lime} />
        <circle cx={x(idx)} cy={y(PTS[idx])} r={7 + 10 * ((f % 24) / 24)} fill="none" stroke={K.lime} strokeWidth="2" opacity={1 - (f % 24) / 24} />
      </svg>
      <div style={{ position: "absolute", top: 530, left: 28, right: 28, display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>
        {["1D", "1W", "1M", "3M", "1Y", "ALL"].map((p) => (
          <span key={p} style={{ padding: "7px 13px", borderRadius: 99, background: p === "1Y" ? K.lime : "transparent", color: p === "1Y" ? "#000" : K.lime }}>{p}</span>
        ))}
      </div>
      <div style={{ position: "absolute", top: 600, left: 20, right: 20, borderRadius: 22, background: K.card, padding: "6px 20px" }}>
        {[["Principal", "2,500.00"], ["Rate", "5.10% APY"], ["Interest", `+${usd(earned)}`]].map(([a, b], i) => (
          <div key={a} style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", borderBottom: i < 2 ? `1px solid ${K.line}` : "none", fontSize: 17 }}>
            <span style={{ color: K.mute }}>{a}</span>
            <span style={{ fontWeight: 600, color: i === 2 ? K.lime : K.white, fontVariantNumeric: "tabular-nums" }}>{b}</span>
          </div>
        ))}
      </div>
      {/* payout notification */}
      <div style={{ position: "absolute", top: 54, left: 12, right: 12, borderRadius: 26, padding: "16px 18px", background: "rgba(38,38,38,.96)", display: "flex", gap: 14, alignItems: "center", transform: `translateY(${(note - 1) * 160}px)`, opacity: note, boxShadow: "0 20px 40px rgba(0,0,0,.6)", zIndex: 7 }}>
        <Img src={staticFile("airdeposits-icon.png")} style={{ width: 44, height: 44, borderRadius: 12 }} />
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}><b>Air Deposits</b><span style={{ color: K.mute }}>now</span></div>
          <div style={{ fontSize: 16, marginTop: 3, lineHeight: 1.3 }}>Your CD matured. 2,627.50 USDC is back in your wallet.</div>
        </div>
      </div>
    </div>
  );
};

// ---------- Scenes ----------
const ColdOpen: React.FC<{ f: number }> = ({ f }) => {
  const words = ["Your", "dollars", "live", "onchain."];
  const card = io(f, bf(3.5), bf(4.5));
  const zoom = io(f, bf(13), bf(16), 1, 1.35, Easing.in(Easing.cubic));
  const dim = io(f, bf(14.5), bf(16), 1, 0, Easing.in(Easing.quad));
  const flat = io(f, bf(10), bf(13), 0, 1, Easing.bezier(0.45, 0, 0.25, 1));
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: K.white, opacity: dim, transform: `scale(${zoom})` }}>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 26, fontSize: 112, fontWeight: 700, letterSpacing: -4.5, transform: `translateY(${-card * 40}px) scale(${1 - card * 0.4})`, opacity: 1 - io(f, bf(7.5), bf(8.2)) }}>
        {words.map((w, i) => <Rise key={w} f={f} at={i * (B * 0.75)}>{w}</Rise>)}
      </div>
      <div style={{ position: "absolute", top: 330 - io(f, bf(7.5), bf(8.5), 0, 120), left: "50%", width: 900, marginLeft: -450, opacity: card }}>
        <div style={{ fontSize: 26, color: K.mute, fontWeight: 500 }}>Wallet balance</div>
        <div style={{ fontSize: 150, fontWeight: 700, letterSpacing: -6, fontVariantNumeric: "tabular-nums", lineHeight: 1.05 }}>$10,000.00</div>
        <div style={{ display: "flex", gap: 14, alignItems: "center", fontSize: 28, fontWeight: 600, marginTop: 4, opacity: io(f, bf(8), bf(9)) }}>
          <span style={{ color: K.mute }}>Interest earned</span>
          <span style={{ color: K.white, fontVariantNumeric: "tabular-nums" }}>$0.00</span>
          <span style={{ color: K.dim }}>· 0.00%</span>
        </div>
        <svg width="900" height="200" style={{ marginTop: 40, overflow: "visible" }}>
          <line x1="0" x2={900 * flat} y1="100" y2="100" stroke="#6E6E6E" strokeWidth="4" strokeLinecap="round" />
          {flat > 0 && <circle cx={900 * flat} cy="100" r="8" fill="#6E6E6E" />}
        </svg>
      </div>
    </AbsoluteFill>
  );
};

const Brand: React.FC<{ f: number }> = ({ f }) => {
  const flash = io(f, 0, 6, 1, 0, Easing.out(Easing.quad));
  const s = io(f, 0, 22, 0.55, 1, Easing.bezier(0.2, 1.4, 0.4, 1));
  const out = io(f, bf(7.4), bf(8), 0, 1, Easing.in(Easing.cubic));
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: K.white, alignItems: "center", justifyContent: "center", opacity: 1 - out, transform: `scale(${1 + out * 0.2})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40, transform: `scale(${s})` }}>
        <Img src={staticFile("airdeposits-icon.png")} style={{ width: 190, height: 190, borderRadius: 46, boxShadow: `0 0 0 2px #2A2A2A, 0 40px 120px -20px rgba(204,255,0,${0.35 * io(f, 0, 20)})` }} />
        <div style={{ fontSize: 168, fontWeight: 800, letterSpacing: -7 }}>Air Deposits</div>
      </div>
      <Rise f={f} at={bf(2.5)} style={{ marginTop: 34 }}>
        <div style={{ fontSize: 54, fontWeight: 600, letterSpacing: -1.5 }}>
          Bank CD rates for your <span style={{ color: K.lime }}>USDC</span>.
        </div>
      </Rise>
      <AbsoluteFill style={{ background: K.lime, opacity: flash }} />
    </AbsoluteFill>
  );
};

const Rate: React.FC<{ f: number }> = ({ f }) => {
  const r = io(f, 4, bf(4), 0, 5.1, Easing.bezier(0.1, 0.8, 0.2, 1));
  const out = io(f, bf(7.4), bf(8), 0, 1, Easing.in(Easing.cubic));
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: K.white, justifyContent: "center", paddingLeft: 200, opacity: 1 - out, transform: `translateX(${-out * 120}px)` }}>
      <Rise f={f} at={0}><div style={{ fontSize: 40, fontWeight: 600, color: K.mute }}>12-month bank CD</div></Rise>
      <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
        <div style={{ fontSize: 400, fontWeight: 800, letterSpacing: -20, lineHeight: 0.95, color: K.lime, fontVariantNumeric: "tabular-nums" }}>{r.toFixed(2)}%</div>
        <div style={{ fontSize: 80, fontWeight: 700, letterSpacing: -2, opacity: io(f, bf(3), bf(4)) }}>APY</div>
      </div>
      <Rise f={f} at={bf(4)}><div style={{ fontSize: 46, fontWeight: 600, letterSpacing: -1 }}>Paid by real banks. Earned on your stablecoins.</div></Rise>
      <div style={{ position: "absolute", bottom: 60, left: 200, fontSize: 22, color: K.dim, opacity: io(f, bf(4), bf(5)) }}>Example rate from the testnet app. Rates vary by bank and term.</div>
    </AbsoluteFill>
  );
};

const STEPS = [
  ["Pick a bank and a term.", "Compare CD rates from US partner banks."],
  ["Deposit USDC.", "Straight from your wallet. Settles in seconds."],
  ["Booked in your name.", "A real CD at the bank, plus an onchain receipt."],
  ["Watch it earn.", "Interest accrues every day until maturity."],
  ["Paid back in USDC.", "Principal plus interest, back in your wallet."],
];
const HowItWorks: React.FC<{ f: number }> = ({ f }) => {
  const step = Math.min(4, Math.floor(f / bf(8)));
  const local = f - bf(8 * step);
  const enter = io(f, 0, 22);
  const out = io(f, bf(39.3), bf(40), 0, 1, Easing.in(Easing.cubic));
  // phone content: slide transition between screens
  const screens = [0, 1, 2, 3];
  const sc = Math.min(3, step);
  const slide = (i: number) => {
    const s0 = bf(8 * i);
    const inP = i === 0 ? 1 : io(f, s0 - 6, s0 + 10, 0, 1, Easing.bezier(0.7, 0, 0.2, 1));
    const nx = bf(8 * (i + 1));
    const outP = i >= 3 ? 0 : io(f, nx - 6, nx + 10, 0, 1, Easing.bezier(0.7, 0, 0.2, 1));
    return (1 - inP) * PW - outP * PW * 0.35;
  };
  const tilt = interpolate(f, [0, bf(40)], [-10, 6]);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: K.white, opacity: 1 - out }}>
      <div style={{ position: "absolute", left: 250, top: 540, width: 900, height: 900, marginLeft: -230, marginTop: -450, borderRadius: 999, background: "radial-gradient(circle, rgba(204,255,0,.13), rgba(204,255,0,0) 62%)" }} />
      <div style={{ position: "absolute", left: 290, top: 90, perspective: 2400 }}>
        <div style={{ transform: `translateY(${(1 - enter) * 700}px) rotateY(${tilt}deg) rotateX(${2 + (1 - enter) * 20}deg) scale(${1 - out * 0.1})`, transformStyle: "preserve-3d" }}>
          <Phone style={{ position: "relative" }}>
            {screens.map((i) => {
              if (Math.abs(i - sc) > 1) return null;
              const xo = slide(i);
              if (xo >= PW || xo <= -PW * 0.35) return null;
              const lf = f - bf(8 * i);
              return (
                <div key={i} style={{ position: "absolute", inset: 0, background: K.bg, transform: `translateX(${xo}px)`, filter: xo < 0 ? `brightness(${1 + xo / PW})` : undefined }}>
                  {i === 0 && <ScreenPick f={lf} />}
                  {i === 1 && <ScreenDeposit f={lf} />}
                  {i === 2 && <ScreenCert f={lf} />}
                  {i === 3 && <ScreenEarn f={lf} payout={Math.max(0, f - bf(32))} />}
                </div>
              );
            })}
          </Phone>
        </div>
      </div>
      {/* step text */}
      <div style={{ position: "absolute", left: 900, top: 330, width: 900 }}>
        <div style={{ display: "flex", gap: 10, marginBottom: 34 }}>
          {STEPS.map((_, i) => (
            <div key={i} style={{ width: 70, height: 6, borderRadius: 3, background: "#262626", overflow: "hidden" }}>
              <div style={{ height: "100%", background: K.lime, width: `${i < step ? 100 : i === step ? io(local, 0, bf(8), 0, 100, Easing.linear) : 0}%` }} />
            </div>
          ))}
        </div>
        <div style={{ position: "relative", height: 330 }}>
          {STEPS.map(([h, s], i) => {
            const at = i === 0 ? 10 : bf(8 * i);
            const outAt = i < 4 ? bf(8 * (i + 1)) - 8 : undefined;
            if (f < at - 2 || (outAt !== undefined && f > outAt + 14)) return null;
            return (
              <div key={i} style={{ position: "absolute", inset: 0 }}>
                <Rise f={f} at={at} out={outAt}><div style={{ fontSize: 26, fontWeight: 600, color: K.lime }}>Step {i + 1} of 5</div></Rise>
                <Rise f={f} at={at + 3} out={outAt}><div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -4.5, lineHeight: 1.02, marginTop: 12 }}>{h}</div></Rise>
                <Rise f={f} at={at + 8} out={outAt}><div style={{ fontSize: 34, fontWeight: 500, color: K.mute, marginTop: 20 }}>{s}</div></Rise>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FACTS = ["USDC is native", "Fees under a cent", "Payments settle in seconds", "Anchors connect to local banks"];
const Stellar: React.FC<{ f: number }> = ({ f }) => {
  const logo = io(f, 0, 20);
  const out = io(f, bf(11.4), bf(12), 0, 1, Easing.in(Easing.cubic));
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: K.white, opacity: 1 - out }}>
      <div style={{ position: "absolute", left: 200, top: 250 }}>
        <Rise f={f} at={0}><div style={{ fontSize: 44, fontWeight: 600, color: K.mute }}>Building on</div></Rise>
        <Img src={staticFile("stellar-white.svg")} style={{ height: 150, marginTop: 24, opacity: logo, transform: `translateY(${(1 - logo) * 40}px)` }} />
      </div>
      <div style={{ position: "absolute", left: 1060, top: 250, width: 720 }}>
        {FACTS.map((t, i) => {
          const at = bf(2 + i * 1.5);
          const p = io(f, at, at + 14);
          return (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 26, padding: "26px 0", borderTop: `1px solid ${K.line}`, opacity: p, transform: `translateX(${(1 - p) * 60}px)` }}>
              <Check size={44} p={io(f, at + 2, at + 18)} />
              <span style={{ fontSize: 50, fontWeight: 700, letterSpacing: -1.6 }}>{t}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const s = io(f, 0, 24, 0.7, 1, Easing.bezier(0.2, 1.3, 0.4, 1));
  const fade = io(f, bf(11), bf(12), 1, 0, Easing.linear);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: K.white, alignItems: "center", justifyContent: "center", opacity: fade }}>
      <div style={{ display: "flex", alignItems: "center", gap: 34, transform: `scale(${s})`, opacity: io(f, 0, 10) }}>
        <Img src={staticFile("airdeposits-icon.png")} style={{ width: 150, height: 150, borderRadius: 36, boxShadow: "0 0 0 2px #2A2A2A" }} />
        <div style={{ fontSize: 136, fontWeight: 800, letterSpacing: -5.5 }}>Air Deposits</div>
      </div>
      <Rise f={f} at={bf(1.5)} style={{ marginTop: 30 }}><div style={{ fontSize: 52, fontWeight: 600, letterSpacing: -1.4 }}>Bank CD rates for your <span style={{ color: K.lime }}>USDC</span>.</div></Rise>
      <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 56, opacity: io(f, bf(3), bf(4)) }}>
        <span style={{ fontSize: 30, color: K.mute, fontWeight: 500 }}>Building on</span>
        <Img src={staticFile("stellar-white.svg")} style={{ height: 46 }} />
      </div>
      <div style={{ position: "absolute", bottom: 90, display: "flex", gap: 40, fontSize: 32, fontWeight: 600, opacity: io(f, bf(4), bf(5)) }}>
        <span style={{ color: K.lime }}>airdeposits.vercel.app</span>
        <span style={{ color: K.dim }}>·</span>
        <span>@airdeposits</span>
      </div>
    </AbsoluteFill>
  );
};

export const RhDemo: React.FC<{ audio?: boolean }> = ({ audio = true }) => {
  const f = useCurrentFrame();
  const sec = (a: number, b: number) => f >= bf(a) && f < bf(b);
  return (
    <AbsoluteFill style={{ background: K.bg }}>
      {sec(0, 16) && <ColdOpen f={f} />}
      {sec(16, 24) && <Brand f={f - bf(16)} />}
      {sec(24, 32) && <Rate f={f - bf(24)} />}
      {sec(32, 72) && <HowItWorks f={f - bf(32)} />}
      {sec(72, 84) && <Stellar f={f - bf(72)} />}
      {f >= bf(84) && <End f={f - bf(84)} />}
      <Grain />
      {audio && <Audio src={staticFile("rh_mix.wav")} />}
    </AbsoluteFill>
  );
};
