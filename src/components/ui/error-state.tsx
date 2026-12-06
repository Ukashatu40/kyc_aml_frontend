'use client';

import { asAppError } from '@/lib/api/errors';

/**
 * Shows the curated message for an error, a retry when retrying could help, and the reference
 * support needs. Never renders the upstream message.
 */
export function ErrorState({
  error,
  onRetry,
  title = 'This couldn’t be loaded',
}: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const e = asAppError(error);
  return (
    <div role="alert" className="rounded-surface border border-danger px-6 py-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-prose">{e.message}</p>
      {e.hint ? <p className="mt-1 max-w-prose text-ink-muted">{e.hint}</p> : null}
      {e.correlationId ? (
        <p className="mt-2 text-sm text-ink-muted">
          Reference: <span className="font-mono">{e.correlationId}</span>
        </p>
      ) : null}
      {onRetry && e.retryable ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 rounded-control border border-border px-4 py-2 font-medium"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}
