// Banknote-style guilloché rosette, drawn procedurally so it stays crisp at any size.
export function Guilloche({ size = 520, rings = 22, className = "" }: { size?: number; rings?: number; className?: string }) {
  const c = size / 2;
  const paths: string[] = [];
  for (let r = 0; r < rings; r++) {
    const base = c * (0.34 + (r / rings) * 0.6);
    const amp = 10 + (r % 5) * 3;
    const lobes = 9 + (r % 3) * 2;
    const phase = r * 0.37;
    let d = "";
    for (let i = 0; i <= 360; i += 2) {
      const t = (i * Math.PI) / 180;
      const rad = base + amp * Math.sin(lobes * t + phase) * Math.cos(3 * t);
      const x = c + rad * Math.cos(t);
      const y = c + rad * Math.sin(t);
      d += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    paths.push(d + "Z");
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={0.6} opacity={0.35 + (i % 4) * 0.12} />
      ))}
    </svg>
  );
}
