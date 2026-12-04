// Pallas mark: a classical marble head (vector master in brand/logo/final).
// Served as a static SVG so it is cached once and never inlined into every page.

const MARK_ASPECT = 1436 / 1748; // width / height of the traced artwork

export function LogoMark({ size = 32, tone = 'white', className = '' }: { size?: number; tone?: 'white' | 'black'; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/brand/pallas-mark-${tone}.svg`}
      alt=""
      aria-hidden="true"
      width={Math.round(size * MARK_ASPECT)}
      height={size}
      className={`shrink-0 select-none ${className}`}
      draggable={false}
    />
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={34} />
      <span className="font-brand text-[1.02rem] font-semibold tracking-[0.3em] text-marble">PALLAS</span>
    </span>
  );
}
