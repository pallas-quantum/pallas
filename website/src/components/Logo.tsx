import { useId } from 'react';

// Aetherion mark: a pediment-shaped "A" (Greek temple gable) inscribed in an
// orbit, with a star at the apex and a lattice node on the orbit.
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  const gradientId = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#9b8cff" />
          <stop offset="0.6" stopColor="#5b95ff" />
          <stop offset="1" stopColor="#63e3e8" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="14" stroke={`url(#${gradientId})`} strokeWidth="1.2" opacity="0.55" />
      <path d="M16 6.5 L7.5 24.5 M16 6.5 L24.5 24.5 M11.6 17.5 H20.4" stroke={`url(#${gradientId})`} strokeWidth="2" strokeLinecap="round" />
      <path d="M9.5 24.5 H22.5" stroke={`url(#${gradientId})`} strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      <circle cx="16" cy="6.5" r="2" fill="#e8ecf8" />
      <circle cx="27.4" cy="9.6" r="1.4" fill="#63e3e8" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ''}`}>
      <LogoMark size={30} />
      <span className="font-display text-[1.05rem] font-semibold tracking-[0.22em] text-starlight">AETHERION</span>
    </span>
  );
}
