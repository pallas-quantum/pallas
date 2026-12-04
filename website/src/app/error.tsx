'use client';

import { useEffect } from 'react';
import { Container } from '@/components/ui';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="grid justify-items-start gap-5 py-28">
      <p className="font-mono text-sm text-fault">Error</p>
      <h1 className="font-display text-3xl font-semibold text-starlight">This page failed to load</h1>
      <p className="max-w-lg text-mist">
        Something went wrong while rendering it. Try again; if it keeps failing, the reference below helps identify the problem.
      </p>
      {error.digest && <p className="font-mono text-xs text-dusk">Reference: {error.digest}</p>}
      <button onClick={reset} className="rounded-[3px] bg-marble px-5 py-2.5 text-sm font-medium text-void hover:bg-white">
        Try again
      </button>
    </Container>
  );
}
