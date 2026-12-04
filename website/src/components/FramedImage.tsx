// A picture presented like a museum panel: outer and inner hairlines, a Greek
// key (meander) band between them, corner ornaments, an inset shadow, and a
// small caption plate. Images are pre-sized WebP files under /brand.

// One Greek-key unit sized to the band (14 px), tiled along each side. The
// vertical sides use the same unit rotated 90 degrees so the key flows around
// the frame instead of stacking.
const BAND = 14;
const keyTile = (rotate: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BAND}" height="${BAND}" viewBox="0 0 14 14" fill="none" stroke="#eef1fa" stroke-opacity="0.38" stroke-width="1.1" stroke-linecap="square"><g transform="rotate(${rotate} 7 7)"><path d="M0 12.5H12.5V1.5H3.5V9H9V5H6.5"/></g></svg>`,
  )}")`;
const H_KEY = keyTile(0);
const V_KEY = keyTile(90);

function Corner({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`absolute z-10 grid h-4 w-4 place-items-center border border-marble/40 bg-void ${className}`}>
      <span className="h-1.5 w-1.5 rotate-45 bg-marble/60" />
    </span>
  );
}

export function FramedImage({
  image,
  focus,
  caption,
  aspect = 'aspect-[4/3]',
  priority = false,
}: {
  image: string; // base name: /brand/{image}-{768,1280,1920}.webp
  focus: string; // Tailwind object-position class
  caption: string;
  aspect?: string;
  priority?: boolean;
}) {
  return (
    <figure className="grid gap-3">
      <div className="relative border border-marble/30 p-[7px]">
        <Corner className="-left-2 -top-2" />
        <Corner className="-right-2 -top-2" />
        <Corner className="-bottom-2 -left-2" />
        <Corner className="-bottom-2 -right-2" />
        {/* meander band: one strip per side */}
        <div className="relative border border-marble/20" style={{ padding: BAND }}>
          <span aria-hidden="true" className="absolute inset-x-0 top-0" style={{ height: BAND, backgroundImage: H_KEY, backgroundRepeat: 'repeat-x', backgroundPosition: 'center' }} />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: BAND, backgroundImage: H_KEY, backgroundRepeat: 'repeat-x', backgroundPosition: 'center' }} />
          <span aria-hidden="true" className="absolute left-0" style={{ top: BAND, bottom: BAND, width: BAND, backgroundImage: V_KEY, backgroundRepeat: 'repeat-y', backgroundPosition: 'center' }} />
          <span aria-hidden="true" className="absolute right-0" style={{ top: BAND, bottom: BAND, width: BAND, backgroundImage: V_KEY, backgroundRepeat: 'repeat-y', backgroundPosition: 'center' }} />
          <div className={`relative overflow-hidden border border-marble/30 ${aspect}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/brand/${image}-1280.webp`}
              srcSet={`/brand/${image}-768.webp 768w, /brand/${image}-1280.webp 1280w`}
              sizes="(min-width: 1024px) 34vw, 92vw"
              alt=""
              width={1280}
              height={720}
              fetchPriority={priority ? 'high' : 'auto'}
              loading={priority ? 'eager' : 'lazy'}
              className={`absolute inset-0 h-full w-full select-none object-cover ${focus}`}
              draggable={false}
            />
            <span aria-hidden="true" className="absolute inset-0 shadow-[inset_0_0_40px_rgba(4,6,12,0.75)]" />
          </div>
        </div>
      </div>
      <figcaption className="flex items-center justify-center gap-3 text-[0.68rem] uppercase tracking-[0.28em] text-dusk">
        <span className="h-px w-8 bg-rim-strong" aria-hidden="true" />
        {caption}
        <span className="h-px w-8 bg-rim-strong" aria-hidden="true" />
      </figcaption>
    </figure>
  );
}
