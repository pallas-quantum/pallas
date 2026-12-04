import { eraTable, WEI_PER_AET } from '@/lib/emission';

// Cumulative scheduled issuance by year. Issuance is linear inside each era,
// so straight segments between era boundaries are exact.
export function EmissionChart({ eras = 12 }: { eras?: number }) {
  const rows = eraTable(eras);
  const points = [{ year: 0, supply: 0 }, ...rows.map((r) => ({ year: r.endsAfterYears, supply: Number(r.cumulativeWei / WEI_PER_AET) }))];
  const W = 720, H = 320, L = 64, R = 20, T = 20, B = 40;
  const maxYear = eras * 4;
  const x = (year: number) => L + (year / maxYear) * (W - L - R);
  const y = (supply: number) => T + (1 - supply / 18e6) * (H - T - B);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.year).toFixed(1)},${y(p.supply).toFixed(1)}`).join(' ');
  const yTicks = [0, 4e6, 8e6, 12e6, 16e6];
  const xTicks = Array.from({ length: eras / 2 + 1 }, (_, i) => i * 8);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="emission-title" className="h-auto w-full">
      <title id="emission-title">Cumulative scheduled PAL issuance by year, approaching 16.82 million</title>
      <defs>
        <linearGradient id="emission-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9b8cff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#5b95ff" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#22304f" strokeDasharray={v ? '3 5' : undefined} />
          <text x={L - 10} y={y(v) + 4} textAnchor="end" fill="#74809f" fontSize="12" fontFamily="var(--font-mono)">
            {v / 1e6}M
          </text>
        </g>
      ))}
      {xTicks.map((yr) => (
        <text key={yr} x={x(yr)} y={H - 14} textAnchor="middle" fill="#74809f" fontSize="12" fontFamily="var(--font-mono)">
          {yr}y
        </text>
      ))}
      <line x1={L} x2={W - R} y1={y(16_819_200)} y2={y(16_819_200)} stroke="#63e3e8" strokeOpacity="0.5" strokeDasharray="2 4" />
      <text x={W - R} y={y(16_819_200) - 8} textAnchor="end" fill="#63e3e8" fontSize="12" fontFamily="var(--font-mono)">
        16.82M scheduled limit
      </text>
      <path d={`${line} L${x(maxYear)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#emission-fill)" />
      <path d={line} fill="none" stroke="#9b8cff" strokeWidth="2.5" />
      {points.slice(1, 4).map((p) => (
        <g key={p.year}>
          <circle cx={x(p.year)} cy={y(p.supply)} r="4" fill="#e8ecf8" />
          <text x={x(p.year) + 8} y={y(p.supply) + 16} fill="#a3aecb" fontSize="12" fontFamily="var(--font-mono)">
            {(p.supply / 1e6).toFixed(2)}M
          </text>
        </g>
      ))}
    </svg>
  );
}
