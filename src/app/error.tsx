'use client';

import { useEffect } from 'react';

/** Last-resort boundary for unexpected rendering failures. Shows no technical detail. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-title font-semibold">Something went wrong</h1>
      <p className="mt-3 text-ink-muted">
        The page couldn’t be shown. Try again; if it keeps happening, quote the reference below.
      </p>
      {process.env.NODE_ENV !== 'production' && error.message ? (
        <p className="mt-4 rounded-control border border-border bg-surface p-3 font-mono text-sm">
          {error.message}
        </p>
      ) : null}
      {error.digest ? (
        <p className="mt-2 text-sm text-ink-muted">
          Reference: <span className="font-mono">{error.digest}</span>
        </p>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 min-h-11 rounded-control border border-border px-4 py-2 font-medium"
      >
        Try again
      </button>
    </main>
  );
}
