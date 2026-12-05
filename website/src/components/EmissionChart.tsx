import { eraTable, WEI_PER_AET } from '@/lib/emission';

// Cumulative scheduled issuance by year. Issuance is linear inside each era,
// so straight segments between era boundaries are exact.
export function EmissionChart({ eras = 12 }: { eras?: number }) {
  const rows = eraTable(eras);
  const points = [{ year: 0, aet: 0 }, ...rows.map((r) => ({ year: r.endsAfterYears, aet: Number(r.cumulativeWei / WEI_PER_AET) }))];
  const W = 880, H = 340, L = 44, R = 12, T = 16, B = 32;
  const maxYear = eras * 4;
  const x = (year: number) => L + (year / maxYear) * (W - L - R);
  const y = (aet: number) => T + (1 - aet / 18e6) * (H - T - B);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.year).toFixed(1)},${y(p.aet).toFixed(1)}`).join(' ');
  const yTicks = [0, 4e6, 8e6, 12e6, 16e6];
  const xTicks = Array.from({ length: eras / 2 + 1 }, (_, i) => i * 8);
  const label = { fill: '#8c7474', fontSize: 11, fontFamily: 'var(--font-plex), system-ui, sans-serif' } as const;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="emission-title" className="h-auto w-full">
      <title id="emission-title">Cumulative scheduled PAL issuance by year, approaching 16.82 million</title>
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#2e1313" strokeOpacity={v ? 0.6 : 1} />
          <text x={L - 8} y={y(v) + 4} textAnchor="end" {...label}>
            {v / 1e6}M
          </text>
        </g>
      ))}
      {xTicks.map((yr) => (
        <text key={yr} x={x(yr)} y={H - 10} textAnchor="middle" {...label}>
          {yr === 0 ? 'Year 0' : yr}
        </text>
      ))}
      <line x1={L} x2={W - R} y1={y(16_819_200)} y2={y(16_819_200)} stroke="#bba9a9" strokeOpacity="0.5" strokeDasharray="3 4" />
      <text x={W - R} y={y(16_819_200) - 8} textAnchor="end" {...label}>
        16.82M scheduled limit
      </text>
      <path d={line} fill="none" stroke="#ff0000" strokeWidth="1.75" />
      {points.slice(1, 4).map((p) => (
        <g key={p.year}>
          <circle cx={x(p.year)} cy={y(p.aet)} r="3" fill="#f8f4f4" />
          <text x={x(p.year) + 8} y={y(p.aet) + 15} {...label} fill="#bba9a9">
            {(p.aet / 1e6).toFixed(2)}M
          </text>
        </g>
      ))}
    </svg>
  );
}
