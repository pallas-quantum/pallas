// Decorative hero background: points of a skewed 2-D lattice (the structure
// ML-DSA's security rests on) drawn as a faint constellation. Deterministic,
// so server and client render the same markup.

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASIS_A = { x: 74, y: 10 };
const BASIS_B = { x: 26, y: 62 };

export function LatticeField({ className }: { className?: string }) {
  const rand = mulberry32(204);
  const points: { x: number; y: number; r: number; bright: boolean }[] = [];
  for (let i = -6; i < 22; i++) {
    for (let j = -2; j < 14; j++) {
      const x = i * BASIS_A.x + j * BASIS_B.x - 120;
      const y = i * BASIS_A.y + j * BASIS_B.y - 80;
      if (x < -60 || x > 1500 || y < -60 || y > 820) continue;
      const roll = rand();
      points.push({ x, y, r: roll > 0.93 ? 2.2 : 1.1, bright: roll > 0.93 });
    }
  }
  const index = new Map(points.map((p, k) => [`${Math.round(p.x)},${Math.round(p.y)}`, k]));
  const edges: [number, number][] = [];
  points.forEach((p, k) => {
    if (!p.bright) return;
    for (const d of [BASIS_A, BASIS_B]) {
      const n = index.get(`${Math.round(p.x + d.x)},${Math.round(p.y + d.y)}`);
      if (n !== undefined) edges.push([k, n]);
    }
  });

  return (
    <svg className={className} viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="lattice-fade" cx="62%" cy="38%" r="70%">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="lattice-mask">
          <rect width="1440" height="760" fill="url(#lattice-fade)" />
        </mask>
      </defs>
      <g mask="url(#lattice-mask)">
        <g className="motion-safe:animate-drift">
          {edges.map(([a, b]) => {
            const p = points[a]!;
            const q = points[b]!;
            return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#5b95ff" strokeOpacity="0.28" strokeWidth="0.8" />;
          })}
          {points.map((p, k) => (
            <circle key={k} cx={p.x} cy={p.y} r={p.r} fill={p.bright ? '#9b8cff' : '#a3aecb'} fillOpacity={p.bright ? 0.9 : 0.35} />
          ))}
        </g>
      </g>
    </svg>
  );
}
