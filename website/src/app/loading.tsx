export default function Loading() {
  return (
    <div className="mx-auto grid w-full max-w-none gap-6 px-5 py-20 md:px-10 xl:px-16" role="status" aria-label="Loading">
      <div className="h-4 w-32 rounded bg-shelf motion-safe:animate-pulse-soft" />
      <div className="h-10 w-2/3 max-w-xl rounded bg-shelf motion-safe:animate-pulse-soft" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 rounded-none border border-rim bg-deep/60 motion-safe:animate-pulse-soft" />
        ))}
      </div>
    </div>
  );
}
