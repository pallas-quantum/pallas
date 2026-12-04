import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import type { MilestoneStatus } from '@/lib/roadmap';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[0.72rem] font-medium uppercase tracking-[0.18em] text-aether">{children}</p>;
}

export function SectionHeading({ eyebrow, title, intro, id }: { eyebrow?: string; title: string; intro?: ReactNode; id?: string }) {
  return (
    <div className="grid max-w-3xl gap-3">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="font-display text-2xl font-semibold tracking-wide text-starlight sm:text-3xl">
        {title}
      </h2>
      {intro && <div className="text-[0.98rem] leading-relaxed text-mist">{intro}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b border-rim/60 bg-gradient-to-b from-abyss to-void">
      <Container className="grid gap-4 py-14 sm:py-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="font-display text-3xl font-semibold tracking-wide text-starlight sm:text-5xl">{title}</h1>
        {intro && <div className="max-w-2xl text-base leading-relaxed text-mist sm:text-lg">{intro}</div>}
        {children}
      </Container>
    </header>
  );
}

export function Card({ children, className = '', as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'article' | 'section' | 'li' }) {
  return <Tag className={`min-w-0 rounded-xl border border-rim bg-deep/70 p-5 sm:p-6 ${className}`}>{children}</Tag>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-aether-deep to-volt text-white shadow-[0_0_24px_-6px_rgba(109,92,232,0.7)] hover:brightness-110',
  secondary: 'border border-rim-strong bg-shelf/60 text-starlight hover:border-aether hover:bg-shelf',
  ghost: 'text-mist hover:text-starlight',
};

export function LinkButton({ href, variant = 'primary', children, className = '', ...rest }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-[filter,background-color,border-color,transform] duration-150 active:scale-[0.97] ${BUTTON_STYLES[variant]} ${className}`}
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
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[0.7rem] font-medium tracking-wide ${PILL_STYLES[tone]} ${className}`}>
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
        <div key={i} className="grid gap-1 border-b border-rim/70 py-3 last:border-0 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-4">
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
    <div className="overflow-x-auto rounded-xl border border-rim">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export const th = 'border-b border-rim bg-abyss px-4 py-3 text-xs font-medium uppercase tracking-[0.1em] text-dusk';
export const td = 'border-b border-rim/60 px-4 py-3 align-top text-mist';
