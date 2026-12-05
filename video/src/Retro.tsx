import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { F, rand } from "./theme";

// ---------- VHS layer: scanlines, noise, tracking roll, chroma, OSD ----------
export const VHS: React.FC<{ children: React.ReactNode; osd?: string; rewind?: boolean; startFrame?: number }> = ({
  children,
  osd = "PLAY ▶",
  rewind = false,
  startFrame = 0,
}) => {
  const f = useCurrentFrame();
  const jx = rewind ? (rand(f * 7) - 0.5) * 10 : 0;
  const rollY = ((f * (rewind ? 38 : 6)) % 1300) - 150;
  const clockMin = 42 + Math.floor((f + startFrame) / 1800);
  const sec = String(Math.floor(((f + startFrame) / 30) % 60)).padStart(2, "0");
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateX(${jx}px)`, filter: `blur(${rewind ? 1 : 0.5}px) saturate(1.15)` }}>
        <AbsoluteFill>{children}</AbsoluteFill>
      </AbsoluteFill>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id="red"><feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" /></filter>
        <filter id="cyan"><feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" /></filter>
      </svg>
      {/* scanlines */}
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, transparent 2px, transparent 4px)" }} />
      {/* grain */}
      <AbsoluteFill style={{ opacity: 0.06, mixBlendMode: "overlay", backgroundImage: `url(${staticFile("grain.png")})`, backgroundPosition: `${Math.floor(rand(f) * 400)}px ${Math.floor(rand(f + 1) * 300)}px` }} />
      {/* tracking roll band */}
      <div style={{ position: "absolute", left: 0, right: 0, top: rollY, height: rewind ? 140 : 46, background: "linear-gradient(180deg, transparent, rgba(255,255,255,0.08), rgba(255,255,255,0.02), transparent)", filter: "blur(2px)" }} />
      {rewind &&
        [0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: rand(f * 13 + i) * 1080, height: 6 + rand(f + i * 5) * 30, background: "rgba(255,255,255,0.18)", transform: `translateX(${(rand(f * 3 + i) - 0.5) * 120}px)` }} />
        ))}
      {/* vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)" }} />
      {/* OSD */}
      <div style={{ position: "absolute", left: 80, top: 56, fontFamily: F.osd, fontSize: 64, color: "#fff", textShadow: "3px 3px 0 #000", letterSpacing: 2 }}>
        {osd}
      </div>
      <div style={{ position: "absolute", right: 80, bottom: 56, fontFamily: F.osd, fontSize: 56, color: "#fff", textShadow: "3px 3px 0 #000", textAlign: "right", lineHeight: 1 }}>
        7:{clockMin}:{sec} PM
        <br />
        MAR 14 1994
      </div>
    </AbsoluteFill>
  );
};

// ---------- 1994 bank commercial ----------
const Grid: React.FC = () => {
  const f = useCurrentFrame();
  const off = (f * 4) % 80;
  return (
    <div style={{ position: "absolute", left: -600, right: -600, bottom: -200, height: 640, perspective: 500 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: "rotateX(62deg)",
          transformOrigin: "50% 100%",
          backgroundImage: `linear-gradient(#ff4fd8 2px, transparent 2px), linear-gradient(90deg, #ff4fd8 2px, transparent 2px)`,
          backgroundSize: "80px 80px",
          backgroundPosition: `0 ${off}px`,
          opacity: 0.85,
        }}
      />
    </div>
  );
};

const Starburst: React.FC<{ size: number; label: string; rot: number }> = ({ size, label, rot }) => {
  const pts: string[] = [];
  for (let i = 0; i < 32; i++) {
    const r = i % 2 === 0 ? size / 2 : size / 2.6;
    const a = (i / 32) * Math.PI * 2;
    pts.push(`${size / 2 + r * Math.cos(a)},${size / 2 + r * Math.sin(a)}`);
  }
  return (
    <div style={{ position: "relative", width: size, height: size, transform: `rotate(${rot}deg)` }}>
      <svg width={size} height={size}>
        <polygon points={pts.join(" ")} fill="#FFE500" stroke="#E4002B" strokeWidth="8" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.retro, fontSize: size * 0.13, color: "#E4002B", textAlign: "center", lineHeight: 1.05, whiteSpace: "pre-line", transform: "rotate(-12deg)" }}>
        {label}
      </div>
    </div>
  );
};

const chrome = (size: number): React.CSSProperties => ({
  fontFamily: F.retro,
  fontSize: size,
  lineHeight: 0.95,
  background: "linear-gradient(180deg, #ffffff 0%, #9be7ff 38%, #1d3c8f 52%, #ffd9fb 70%, #ffffff 100%)",
  WebkitBackgroundClip: "text",
  color: "transparent",
  filter: "drop-shadow(6px 6px 0 #2a0a5e) drop-shadow(10px 10px 0 #ff2fb3)",
  textAlign: "center",
});

export const Commercial1994: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // beat 1: 0-75 question, beat 2: 75-165 title, beat 3: 165-240 rate
  const b2 = spring({ frame: f - 75, fps, config: { damping: 9, mass: 0.7 } });
  const b3 = spring({ frame: f - 165, fps, config: { damping: 8, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #120046 0%, #4b0f8a 55%, #ff4fa3 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: "50%", top: 300, width: 520, height: 520, marginLeft: -260, borderRadius: "50%", background: "linear-gradient(180deg, #ffe066 0%, #ff7a2f 50%, #ff2f8c 100%)", opacity: 0.9 }} />
      <Grid />
      {f < 75 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 120 }}>
          <div style={{ ...chrome(110), transform: `translateY(${interpolate(f, [0, 12], [60, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) })}px)` }}>
            TIRED OF YOUR MONEY
            <br />
            JUST SITTING THERE?
          </div>
        </AbsoluteFill>
      )}
      {f >= 75 && f < 165 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: F.retro, fontSize: 52, color: "#FFE500", textShadow: "4px 4px 0 #2a0a5e", marginBottom: 20, opacity: b2 }}>INTRODUCING</div>
          <div style={{ ...chrome(150), transform: `scale(${0.4 + b2 * 0.6}) rotate(0deg)` }}>
            CERTIFICATE
            <br />
            OF DEPOSIT!
          </div>
        </AbsoluteFill>
      )}
      {f >= 165 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ ...chrome(300), transform: `scale(${0.3 + b3 * 0.7})` }}>5.25%</div>
          <div style={{ fontFamily: F.retro, fontSize: 70, color: "#FFE500", textShadow: "5px 5px 0 #2a0a5e", marginTop: 10 }}>GUARANTEED!*</div>
          <div style={{ position: "absolute", bottom: 150, width: "100%", textAlign: "center", fontFamily: F.sans, fontSize: 24, color: "rgba(255,255,255,0.8)" }}>
            *Illustrative 1990s bank ad. Substantial penalty for early withdrawal.
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
