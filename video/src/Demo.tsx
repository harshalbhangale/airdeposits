import { AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "./theme";
import { Commercial1994, VHS } from "./Retro";

// Timeline (30 fps). Voiceover is mixed afterwards with ffmpeg at these frames.
export const T = {
  retro: [0, 240],
  rewind: [240, 285],
  wallet: [285, 435],
  brand: [435, 525],
  hero: [525, 780],
  app: [780, 1080],
  payout: [1080, 1260],
  end: [1260, 1470],
} as const;
export const TOTAL = 1470;

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Logo: React.FC<{ size: number; draw?: number; dark?: boolean }> = ({ size, draw = 1 }) => (
  <Img
    src={staticFile("airdeposits-icon.png")}
    style={{ width: size, height: size, transform: `scale(${0.6 + 0.4 * draw}) rotate(${(1 - draw) * -8}deg)`, opacity: Math.min(1, draw * 1.6), boxShadow: `0 ${20 * draw}px ${50 * draw}px -20px rgba(91,46,255,.55)`, borderRadius: size * 0.235 }}
  />
);

const Caption: React.FC<{ text: string; from: number; to: number; dark?: boolean }> = ({ text, from, to, dark }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 8, to - 8, to], [0, 1, 1, 0], clamp);
  const y = interpolate(f, [from, from + 12], [24, 0], { ...clamp, easing: ease });
  return (
    <div style={{ position: "absolute", left: 100, bottom: 70, opacity: o, transform: `translateY(${y}px)`, fontFamily: F.display, fontWeight: 600, fontSize: 46, letterSpacing: -1, color: "#fff", background: dark ? C.engraveDeep : C.ink, padding: "18px 30px", borderRadius: 22, boxShadow: "0 24px 60px -24px rgba(14,42,71,.6)", maxWidth: 1400 }}>
      {text}
    </div>
  );
};

// ---------- Rewind ----------
const Rewind: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {f < 30 ? (
        <VHS osd="◀◀ REW" rewind startFrame={240}>
          <AbsoluteFill style={{ transform: `scaleY(${1 - f / 60}) translateY(${f * 9}px)` }}>
            <Commercial1994 />
          </AbsoluteFill>
        </VHS>
      ) : (
        <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 200, color: "#fff", letterSpacing: -8, opacity: interpolate(f, [30, 34], [0, 1], clamp) }}>2026</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ---------- Wallet earns nothing vs a CD (rate race) ----------
const Wallet: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 18 } });
  const race = interpolate(f, [40, 130], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const W = 760, H = 380;
  const pts = Array.from({ length: 61 }, (_, i) => {
    const t = (i / 60) * race;
    const v = 250000 * Math.pow(1.048, t * 5);
    return `${(t * W).toFixed(1)},${(H - ((v - 240000) / 90000) * H).toFixed(1)}`;
  });
  const cdNow = 250000 * Math.pow(1.048, race * 5);
  return (
    <AbsoluteFill style={{ background: C.paper, alignItems: "center", justifyContent: "center", gap: 0 }}>
      <div style={{ display: "flex", gap: 80, alignItems: "center", transform: `scale(${0.94 + pop * 0.06})`, opacity: pop }}>
        <div style={{ width: 560, background: "#fff", borderRadius: 32, border: `1px solid ${C.line}`, padding: 48, boxShadow: "0 40px 80px -40px rgba(14,42,71,.45)" }}>
          <div style={{ fontFamily: F.sans, fontSize: 28, color: C.inkFaint }}>Wallet balance</div>
          <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 92, color: C.ink, letterSpacing: -3, marginTop: 8 }}>250,000</div>
          <div style={{ fontFamily: F.sans, fontSize: 30, color: C.inkSoft }}>USDC</div>
          <div style={{ marginTop: 40, paddingTop: 28, borderTop: `2px dashed ${C.line}`, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontFamily: F.sans, fontSize: 28, color: C.inkFaint }}>Earning</span>
            <span style={{ fontFamily: F.display, fontWeight: 600, fontSize: 64, color: "#B4541A" }}>0.00%</span>
          </div>
        </div>
        <div style={{ position: "relative", width: W, height: H + 80 }}>
          <svg width={W + 40} height={H + 40} style={{ overflow: "visible" }}>
            <line x1={0} x2={W * race} y1={H - (10000 / 90000) * H} y2={H - (10000 / 90000) * H} stroke={C.inkFaint} strokeWidth={6} strokeLinecap="round" />
            <polyline points={pts.join(" ")} fill="none" stroke={C.engrave} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ position: "absolute", left: 0, bottom: 0, fontFamily: F.sans, fontSize: 26, color: C.inkFaint }}>Same dollars, 5 years</div>
          <div style={{ position: "absolute", right: 0, top: -10, textAlign: "right", opacity: race }}>
            <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 56, color: C.engrave }}>+${Math.round((cdNow - 250000) / 1000)}k</div>
            <div style={{ fontFamily: F.sans, fontSize: 24, color: C.inkSoft }}>in a bank CD at 4.8%</div>
          </div>
          <div style={{ position: "absolute", right: 0, top: H - 120, fontFamily: F.sans, fontSize: 24, color: C.inkFaint, opacity: race }}>USDC in a wallet: $0</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Brand reveal ----------
const Brand: React.FC = () => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [0, 28], [0, 1], { ...clamp, easing: ease });
  const word = interpolate(f, [14, 34], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: C.paper, alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <Logo size={150} draw={draw} />
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 150, color: C.ink, letterSpacing: -6, opacity: word, transform: `translateX(${(1 - word) * -30}px)`, clipPath: `inset(0 ${(1 - word) * 100}% 0 0)` }}>
          Air Deposits
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Browser frame + 2.5D camera over real screenshots ----------
type Shot = { src: string; from: number; to: number };
type Cam = { at: number; x: number; y: number; z: number; rx?: number; ry?: number };

const camAt = (f: number, keys: Cam[]) => {
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (f >= keys[i].at && f <= keys[i + 1].at) { a = keys[i]; b = keys[i + 1]; break; }
  if (f <= keys[0].at) return keys[0];
  if (f >= keys[keys.length - 1].at) return keys[keys.length - 1];
  const t = ease((f - a.at) / (b.at - a.at));
  const m = (p: number, q: number) => p + (q - p) * t;
  return { at: f, x: m(a.x, b.x), y: m(a.y, b.y), z: m(a.z, b.z), rx: m(a.rx ?? 0, b.rx ?? 0), ry: m(a.ry ?? 0, b.ry ?? 0) };
};

const Browser: React.FC<{ shots: Shot[]; cam: Cam[]; url: string; scroll?: [number, number, number, number] }> = ({ shots, cam, url, scroll }) => {
  const f = useCurrentFrame();
  const c = camAt(f, cam);
  const W = 1600, H = 1000;
  const sy = scroll ? interpolate(f, [scroll[0], scroll[1]], [scroll[2], scroll[3]], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 0;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 30%, #ffffff 0%, ${C.paper} 60%, ${C.mist} 100%)`, perspective: 2400 }}>
      <div
        style={{
          position: "absolute",
          left: 960 - W / 2,
          top: 540 - (H + 52) / 2,
          width: W,
          height: H + 52,
          transformOrigin: "50% 50%",
          transform: `translate(${-c.x * c.z}px, ${-c.y * c.z}px) scale(${c.z}) rotateX(${c.rx}deg) rotateY(${c.ry}deg)`,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 60px 120px -50px rgba(14,42,71,.55), 0 0 0 1px rgba(14,42,71,.08)",
        }}
      >
        <div style={{ height: 52, background: "#F7FAFC", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 10, padding: "0 20px" }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((col) => <span key={col} style={{ width: 14, height: 14, borderRadius: 7, background: col }} />)}
          <div style={{ marginLeft: 24, flex: 1, maxWidth: 520, height: 32, borderRadius: 10, background: "#fff", border: `1px solid ${C.line}`, fontFamily: F.sans, fontSize: 17, color: C.inkSoft, display: "flex", alignItems: "center", paddingLeft: 14 }}>
            {url}
          </div>
        </div>
        <div style={{ position: "relative", width: W, height: H, overflow: "hidden" }}>
          {shots.map((s, i) => {
            const o = interpolate(f, [s.from, s.from + 6, s.to - 1, s.to], [i === 0 ? 1 : 0, 1, 1, i === shots.length - 1 ? 1 : 0], clamp);
            return <Img key={s.src} src={staticFile(`shots/${s.src}`)} style={{ position: "absolute", left: 0, top: -sy, width: W, opacity: o }} />;
          })}
        </div>
      </div>
      <div style={{ position: "absolute", right: 40, bottom: 24, fontFamily: F.sans, fontSize: 18, color: C.inkFaint }}>Rates shown are illustrative.</div>
    </AbsoluteFill>
  );
};

const Hero: React.FC = () => (
  <>
    <Browser
      url="airdeposits.xyz"
      shots={[{ src: "land_full.png", from: 0, to: 255 }]}
      cam={[
        { at: 0, x: 0, y: 0, z: 1.08, ry: -6 },
        { at: 70, x: 0, y: 0, z: 1.0, ry: 0 },
        { at: 120, x: 330, y: 30, z: 1.55 },
        { at: 200, x: 330, y: 60, z: 1.6 },
        { at: 255, x: 0, y: 0, z: 1.0 },
      ]}
      scroll={[205, 250, 0, 1000]}
    />
    <Caption text="Bank CDs, for your stablecoins." from={10} to={110} />
    <Caption text="See your rate, interest and payout date upfront." from={118} to={205} />
  </>
);

const App: React.FC = () => (
  <>
    <Browser
      url="airdeposits.xyz/app"
      shots={[
        { src: "dash_funded.png", from: 0, to: 55 },
        { src: "sheet_bank.png", from: 55, to: 115 },
        { src: "sheet_amount.png", from: 115, to: 165 },
        { src: "sheet_review.png", from: 165, to: 215 },
        { src: "sheet_confirming.png", from: 215, to: 235 },
        { src: "sheet_done.png", from: 235, to: 300 },
      ]}
      cam={[
        { at: 0, x: 0, y: 0, z: 1.0 },
        { at: 45, x: -60, y: -160, z: 1.25 },
        { at: 70, x: 560, y: -300, z: 1.95 },
        { at: 115, x: 560, y: -280, z: 2.0 },
        { at: 135, x: 560, y: -240, z: 2.0 },
        { at: 180, x: 560, y: -130, z: 1.95 },
        { at: 225, x: 560, y: -130, z: 1.95 },
        { at: 255, x: 560, y: -110, z: 2.05 },
        { at: 300, x: 560, y: -110, z: 2.1 },
      ]}
    />
    <Caption text="Pick a bank. Deposit USDC on Arbitrum." from={8} to={160} />
    <Caption text="Booked in your name. Receipt in your wallet." from={240} to={298} />
  </>
);

const Payout: React.FC = () => (
  <>
    <Browser
      url="airdeposits.xyz/app"
      shots={[
        { src: "dash_cd.png", from: 0, to: 55 },
        { src: "dash_matured.png", from: 55, to: 100 },
        { src: "dash_withdrawn.png", from: 100, to: 180 },
      ]}
      cam={[
        { at: 0, x: 100, y: 140, z: 1.5 },
        { at: 90, x: 160, y: 140, z: 1.65 },
        { at: 112, x: 120, y: -210, z: 1.25 },
        { at: 180, x: 120, y: -210, z: 1.3 },
      ]}
    />
    <Caption text="Principal + interest, back in your wallet." from={10} to={175} />
  </>
);

const End: React.FC = () => {
  const f = useCurrentFrame();
  const draw = interpolate(f, [0, 24], [0, 1], { ...clamp, easing: ease });
  const up = (d: number) => interpolate(f, [d, d + 18], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ background: C.ink, alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Logo size={120} draw={draw} dark />
        <div style={{ fontFamily: F.display, fontWeight: 600, fontSize: 120, color: "#fff", letterSpacing: -5, opacity: up(10) }}>Air Deposits</div>
      </div>
      <div style={{ marginTop: 30, fontFamily: F.sans, fontSize: 40, color: "rgba(255,255,255,.75)", opacity: up(30), transform: `translateY(${(1 - up(30)) * 16}px)` }}>
        Your stablecoins, earning like it's 1994.
      </div>
      <div style={{ position: "absolute", bottom: 90, display: "flex", gap: 60, fontFamily: F.sans, fontSize: 30, color: "rgba(255,255,255,.7)", opacity: up(55) }}>
        <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
          Built on <Img src={staticFile("arbitrum-full.png")} style={{ height: 46 }} />
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
          Next on <Img src={staticFile("robinhood-white.png")} style={{ height: 34 }} /> <span style={{ color: "#fff" }}>Chain</span>
        </span>
        <span style={{ color: "#fff" }}>airdeposits.xyz</span>
      </div>
    </AbsoluteFill>
  );
};

const S: React.FC<{ r: readonly [number, number]; children: React.ReactNode }> = ({ r, children }) => (
  <Sequence from={r[0]} durationInFrames={r[1] - r[0]}>{children}</Sequence>
);

export const Demo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <S r={T.retro}>
      <VHS>
        <Commercial1994 />
      </VHS>
    </S>
    <S r={T.rewind}><Rewind /></S>
    <S r={T.wallet}>
      <Wallet />
      <Caption text="Your dollars live onchain now. And earn nothing." from={10} to={145} />
    </S>
    <S r={T.brand}><Brand /></S>
    <S r={T.hero}><Hero /></S>
    <S r={T.app}><App /></S>
    <S r={T.payout}><Payout /></S>
    <S r={T.end}><End /></S>
  </AbsoluteFill>
);
