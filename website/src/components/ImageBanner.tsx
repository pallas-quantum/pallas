import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

// Full-bleed photographic band with a text column on one side. The gradient
// darkens the text side so copy stays readable; images are pre-sized WebP
// files (768/1280/1920 px) under /brand.
export function ImageBanner({
  id,
  image,
  focus,
  side,
  eyebrow,
  title,
  body,
  link,
}: {
  id: string;
  image: string; // e.g. "hero-ruins" -> /brand/hero-ruins-{768,1280,1920}.webp
  focus: string; // Tailwind object-position class, e.g. "object-[78%_25%]"
  side: 'left' | 'right';
  eyebrow: string;
  title: string;
  body: string;
  link: { href: string; label: string };
}) {
  const horizontal =
    side === 'left'
      ? 'bg-[linear-gradient(90deg,#04060c_0%,rgba(4,6,12,0.88)_28%,rgba(4,6,12,0.35)_58%,rgba(4,6,12,0.12)_100%)]'
      : 'bg-[linear-gradient(270deg,#04060c_0%,rgba(4,6,12,0.88)_28%,rgba(4,6,12,0.35)_58%,rgba(4,6,12,0.12)_100%)]';
  const column = side === 'left' ? 'md:col-span-7 lg:col-span-5' : 'md:col-span-7 md:col-start-6 lg:col-span-5 lg:col-start-8';

  return (
    <section aria-labelledby={id} className="relative isolate overflow-hidden border-t border-rim/45">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/brand/${image}-1280.webp`}
        srcSet={`/brand/${image}-768.webp 768w, /brand/${image}-1280.webp 1280w, /brand/${image}-1920.webp 1920w`}
        sizes="100vw"
        alt=""
        width={1920}
        height={1081}
        loading="lazy"
        decoding="async"
        className={`absolute inset-0 -z-20 h-full w-full select-none object-cover ${focus}`}
        draggable={false}
      />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(4,6,12,0.5)_0%,rgba(4,6,12,0.85)_60%,#04060c_100%)] md:hidden" />
      <div className={`absolute inset-0 -z-10 hidden md:block ${horizontal}`} />
      <div className="absolute inset-0 -z-10 hidden bg-[linear-gradient(180deg,#04060c_0%,transparent_18%,transparent_78%,#04060c_100%)] md:block" />
      <div className="grid min-h-[520px] px-5 md:min-h-[640px] md:grid-cols-12 md:gap-10 md:px-10 xl:px-16">
        <div className={`grid content-center gap-6 py-20 ${column}`}>
          <p className="font-brand text-sm tracking-[0.3em] text-mist">{eyebrow}</p>
          <h2 id={id} className="font-display text-[2.6rem] font-medium leading-[1.04] text-marble sm:text-6xl">
            {title}
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-starlight/85">{body}</p>
          <Link
            href={link.href}
            className="inline-flex w-fit items-center gap-1.5 text-sm text-marble underline decoration-mist/50 underline-offset-4 hover:decoration-marble"
          >
            {link.label} <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
