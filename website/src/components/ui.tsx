import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import type { MilestoneStatus } from '@/lib/roadmap';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-[0.7rem] font-medium uppercase tracking-[0.24em] text-aether">
      <span className="h-px w-6 bg-aether/60" aria-hidden="true" />
      {children}
    </p>
  );
}

export function SectionHeading({ eyebrow, title, intro, id }: { eyebrow?: string; title: string; intro?: ReactNode; id?: string }) {
  return (
    <div className="grid max-w-3xl gap-4">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="font-display text-[2rem] font-medium leading-[1.1] text-starlight sm:text-[2.6rem]">
        {title}
      </h2>
      {intro && <div className="text-[0.98rem] leading-relaxed text-mist">{intro}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative isolate overflow-hidden border-b border-rim/50 bg-[radial-gradient(ellipse_at_85%_0%,rgba(109,92,232,0.16),transparent_55%)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/pallas-mark-white.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-6 -z-10 hidden h-[130%] w-auto opacity-[0.05] md:block"
      />
      <Container className="grid gap-5 py-16 sm:py-24">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] text-marble sm:text-6xl">{title}</h1>
        {intro && <div className="max-w-2xl text-base leading-relaxed text-mist sm:text-lg">{intro}</div>}
        {children}
      </Container>
    </header>
  );
}

export function Card({ children, className = '', as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'article' | 'section' | 'li' }) {
  return <Tag className={`min-w-0 rounded-2xl border border-rim/70 bg-deep/40 p-6 sm:p-7 ${className}`}>{children}</Tag>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-marble text-void shadow-[0_0_30px_-8px_rgba(155,140,255,0.6)] hover:bg-white',
  secondary: 'border border-rim-strong text-starlight hover:border-mist hover:bg-shelf/40',
  ghost: 'text-mist hover:text-starlight',
};

export function LinkButton({ href, variant = 'primary', children, className = '', ...rest }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-[filter,background-color,border-color,transform] duration-150 active:scale-[0.97] ${BUTTON_STYLES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </Link>
  );
}

const PILL_STYLES = {
  ok: 'border-ok/40 bg-ok/10 text-ok',
  caution: 'border-caution/40 bg-caution/10 text-caution',
  fault: 'border-fault/40 bg-fault/10 text-fault',
  info: 'border-volt/40 bg-volt/10 text-volt',
  neutral: 'border-rim-strong bg-shelf text-mist',
  aether: 'border-aether/40 bg-aether/10 text-aether',
} as const;
export type PillTone = keyof typeof PILL_STYLES;

export function Pill({ tone = 'neutral', children, className = '' }: { tone?: PillTone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[0.7rem] font-medium tracking-[0.06em] ${PILL_STYLES[tone]} ${className}`}>
      {children}
    </span>
  );
}

export const MILESTONE_TONE: Record<MilestoneStatus, PillTone> = {
  completed: 'ok',
  'in-progress': 'info',
  planned: 'neutral',
  delayed: 'caution',
};

export function ProposedTag() {
  return <Pill tone="aether">Proposed</Pill>;
}

export function KeyValueList({ rows, className = '' }: { rows: { label: ReactNode; value: ReactNode; hint?: ReactNode }[]; className?: string }) {
  return (
    <dl className={`grid gap-0 text-sm ${className}`}>
      {rows.map((row, i) => (
        <div key={i} className="grid gap-1 border-b border-rim/70 py-3 last:border-0 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)] sm:gap-5">
          <dt className="text-dusk">{row.label}</dt>
          <dd className="min-w-0 break-words font-mono text-[0.85rem] text-starlight tabular-nums">
            {row.value}
            {row.hint && <span className="mt-1 block font-sans text-xs text-dusk">{row.hint}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-xs font-medium uppercase tracking-[0.12em] text-dusk">{label}</span>
      <span className="truncate font-mono text-xl text-starlight tabular-nums sm:text-2xl">{value}</span>
      {hint && <span className="text-xs text-dusk">{hint}</span>}
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-rim/70">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export const th = 'border-b border-rim bg-abyss px-4 py-3 text-xs font-medium uppercase tracking-[0.1em] text-dusk';
export const td = 'border-b border-rim/60 px-4 py-3 align-top text-mist';
