// Hero visual: the Pallas head inside an engraved instrument dial — fine tick
// marks, two slow counter-rotating orbits with lattice nodes. Decorative only.

const TICKS = Array.from({ length: 120 }, (_, i) => i);

export function HeroStatue({ className = '' }: { className?: string }) {
  return (
    <div className={`relative aspect-square w-full ${className}`} aria-hidden="true">
      <div className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle_at_50%_42%,rgba(155,140,255,0.32),rgba(91,149,255,0.10)_45%,transparent_70%)] blur-2xl" />
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="hero-ring" x1="0" y1="0" x2="400" y2="400" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#9b8cff" stopOpacity="0.7" />
            <stop offset="1" stopColor="#63e3e8" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="190" fill="none" stroke="#22304f" strokeWidth="1" />
        <g stroke="#34446b">
          {TICKS.map((i) => {
            const a = (i * 3 * Math.PI) / 180;
            const long = i % 10 === 0;
            const r0 = long ? 178 : 183;
            return (
              <line
                key={i}
                x1={(200 + r0 * Math.cos(a)).toFixed(2)}
                y1={(200 + r0 * Math.sin(a)).toFixed(2)}
                x2={(200 + 190 * Math.cos(a)).toFixed(2)}
                y2={(200 + 190 * Math.sin(a)).toFixed(2)}
                strokeWidth={long ? 1.4 : 0.8}
              />
            );
          })}
        </g>
        <g className="origin-center motion-safe:animate-orbit">
          <circle cx="200" cy="200" r="160" fill="none" stroke="url(#hero-ring)" strokeWidth="1" strokeDasharray="2 6" />
          <circle cx="360" cy="200" r="3.5" fill="#9b8cff" />
          <circle cx="120" cy="61.4" r="2.5" fill="#63e3e8" />
        </g>
        <g className="origin-center motion-safe:animate-orbit-rev">
          <circle cx="200" cy="200" r="132" fill="none" stroke="#22304f" strokeWidth="1" />
          <circle cx="106.7" cy="293.3" r="3" fill="#5b95ff" />
        </g>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/pallas-mark-white.svg"
        alt=""
        className="absolute left-1/2 top-[49%] h-[60%] w-auto -translate-x-1/2 -translate-y-1/2 select-none drop-shadow-[0_0_40px_rgba(155,140,255,0.25)]"
        draggable={false}
      />
    </div>
  );
}
