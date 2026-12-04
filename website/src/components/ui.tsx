import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import type { MilestoneStatus } from '@/lib/roadmap';
import { FramedImage } from './FramedImage';

/*
  Full-width ledger grid. Horizontal rules run edge to edge; content is inset
  by FRAME_PAD on every band, never by ad-hoc padding on individual rows, so
  all text aligns to the same left edge and 12-column grid.
*/
export const FRAME_WIDTH = 'max-w-none';
export const FRAME_PAD = 'px-5 md:px-10 xl:px-16';
const RULE = 'border-rim/45';

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full ${FRAME_WIDTH} ${FRAME_PAD} ${className}`}>{children}</div>;
}

// A full-frame-width band with a rule on top: label column on the left, content on the right.
export function Section({
  label,
  id,
  children,
  className = '',
  aside,
}: {
  label: string;
  id?: string;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`mx-auto w-full ${FRAME_WIDTH} border-t ${RULE}`}>
      <div className={`grid gap-8 py-14 md:grid-cols-12 md:gap-10 md:py-20 ${FRAME_PAD} ${className}`}>
        <div className="grid content-start gap-3 md:col-span-3">
          <h2 id={id} className="text-sm text-dusk">
            {label}
          </h2>
          {aside}
        </div>
        <div className="min-w-0 md:col-span-9">{children}</div>
      </div>
    </section>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-sm text-dusk">{children}</p>;
}

export function SectionHeading({ eyebrow, title, intro, id }: { eyebrow?: string; title: string; intro?: ReactNode; id?: string }) {
  return (
    <div className="grid max-w-3xl gap-4">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 id={id} className="font-display text-[2rem] font-medium leading-[1.1] text-marble sm:text-[2.5rem]">
        {title}
      </h2>
      {intro && <div className="max-w-2xl text-[0.98rem] leading-relaxed text-mist">{intro}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  intro,
  children,
  image,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
  // Optional picture: base name of /brand/{image}-{768,1280,1920}.webp.
  // 'framed' shows it as a bordered panel beside the text; 'background' fills the header.
  image?: { name: string; focus: string; variant?: 'background' | 'framed'; caption?: string };
}) {
  if (image?.variant === 'framed') {
    return (
      <header className={`mx-auto w-full ${FRAME_WIDTH} border-b ${RULE}`}>
        <div className={`grid gap-10 pb-14 pt-16 md:grid-cols-12 md:pb-20 md:pt-24 ${FRAME_PAD}`}>
          <p className="text-sm text-dusk md:col-span-3 md:pt-4">{eyebrow}</p>
          <div className="grid content-start gap-5 md:col-span-9 lg:col-span-5">
            <h1 className="font-display text-[2.6rem] font-medium leading-[1.04] text-marble sm:text-6xl">{title}</h1>
            {intro && <div className="max-w-2xl text-base leading-relaxed text-mist sm:text-lg">{intro}</div>}
            {children}
          </div>
          <div className="md:col-span-9 md:col-start-4 lg:col-span-4 lg:col-start-auto">
            <FramedImage image={image.name} focus={image.focus} caption={image.caption ?? eyebrow} priority />
          </div>
        </div>
      </header>
    );
  }
  return (
    <header className={`relative isolate mx-auto w-full overflow-hidden ${FRAME_WIDTH} border-b ${RULE}`}>
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/brand/${image.name}-1280.webp`}
            srcSet={`/brand/${image.name}-768.webp 768w, /brand/${image.name}-1280.webp 1280w, /brand/${image.name}-1920.webp 1920w`}
            sizes="100vw"
            alt=""
            width={1920}
            height={1081}
            fetchPriority="high"
            className={`absolute inset-0 -z-20 h-full w-full select-none object-cover ${image.focus}`}
            draggable={false}
          />
          {/* Heavier than the home-page banners: header controls (tabs, search) must stay legible. */}
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(4,6,12,0.88)_0%,rgba(4,6,12,0.62)_45%,rgba(4,6,12,0.38)_100%)]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_60%,#04060c_100%)]" />
        </>
      )}
      <div className={`grid gap-5 pb-14 pt-16 md:grid-cols-12 md:gap-10 md:pb-20 md:pt-24 ${FRAME_PAD}`}>
        <p className="text-sm text-dusk md:col-span-3 md:pt-4">{eyebrow}</p>
        <div className="grid gap-5 md:col-span-9">
          <h1 className="font-display text-[2.6rem] font-medium leading-[1.04] text-marble sm:text-6xl">{title}</h1>
          {intro && <div className="max-w-2xl text-base leading-relaxed text-mist sm:text-lg">{intro}</div>}
          {children}
        </div>
      </div>
    </header>
  );
}

export function Card({ children, className = '', as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'article' | 'section' | 'li' }) {
  return <Tag className={`min-w-0 border ${RULE} bg-abyss/60 p-6 sm:p-7 ${className}`}>{children}</Tag>;
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-marble text-void hover:bg-white',
  secondary: 'border border-rim-strong text-starlight hover:border-mist',
  ghost: 'text-mist hover:text-starlight',
};

export function LinkButton({ href, variant = 'primary', children, className = '', ...rest }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return (
    <Link
      href={href}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-[3px] px-5 text-sm font-medium transition-colors duration-150 ${BUTTON_STYLES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </Link>
  );
}

// Status tags: a small coloured square and plain text — no capsules.
const PILL_DOT = {
  ok: 'bg-ok',
  caution: 'bg-caution',
  fault: 'bg-fault',
  info: 'bg-volt',
  neutral: 'bg-dusk',
  aether: 'bg-aether',
} as const;
export type PillTone = keyof typeof PILL_DOT;

export function Pill({ tone = 'neutral', children, className = '' }: { tone?: PillTone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex max-w-full items-baseline gap-2 text-xs text-mist ${className}`}>
      <span className={`h-1.5 w-1.5 shrink-0 -translate-y-px ${PILL_DOT[tone]}`} aria-hidden="true" />
      {children}
    </span>
  );
}

export const MILESTONE_TONE: Record<MilestoneStatus, PillTone> = {
  completed: 'ok',
  'in-progress': 'aether',
  planned: 'neutral',
  delayed: 'caution',
};

export function ProposedTag() {
  return <Pill tone="aether">Proposed</Pill>;
}

export function KeyValueList({ rows, className = '', framed = false }: { rows: { label: ReactNode; value: ReactNode; hint?: ReactNode }[]; className?: string; framed?: boolean }) {
  return (
    <dl className={`grid gap-0 text-sm ${framed ? `border-y ${RULE}` : ''} ${className}`}>
      {rows.map((row, i) => (
        <div key={i} className={`grid gap-1 border-b ${RULE} py-3 last:border-0 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-6`}>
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
      <span className="text-xs text-dusk">{label}</span>
      <span className="truncate font-mono text-xl text-starlight tabular-nums sm:text-2xl">{value}</span>
      {hint && <span className="text-xs text-dusk">{hint}</span>}
    </div>
  );
}

export function StatGrid({ items }: { items: { label: string; value: ReactNode; hint?: ReactNode }[] }) {
  return (
    <dl className={`grid grid-cols-2 gap-px border-y ${RULE} bg-rim/45 sm:grid-cols-3`}>
      {items.map((item, i) => (
        <div key={item.label} className={`grid min-w-0 content-start gap-1 bg-void py-5 pr-4 ${i % 2 ? 'pl-4' : 'pl-0'} ${i % 3 ? 'sm:pl-6' : 'sm:pl-0'}`}>
          <dt className="text-xs text-dusk">{item.label}</dt>
          <dd className="truncate font-mono text-xl text-marble tabular-nums">{item.value}</dd>
          {item.hint && <dd className="text-xs text-dusk">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className={`overflow-x-auto border ${RULE}`}>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}

export const th = `border-b ${RULE} bg-abyss px-4 py-3 text-xs font-medium text-dusk`;
export const td = `border-b ${RULE} px-4 py-3 align-top text-mist`;
