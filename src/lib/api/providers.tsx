'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AppError } from './errors';

/** A 401 means the session ended (idle or absolute timeout): go to sign-in, remembering only the path. */
function handleSessionEnd(error: unknown) {
  if (error instanceof AppError && error.code === 'AUTHENTICATION_ERROR') {
    const here = window.location.pathname;
    const target =
      here === '/sign-in' ? '/sign-in' : `/sign-in?returnTo=${encodeURIComponent(here)}`;
    window.location.assign(target);
  }
}

function makeClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleSessionEnd }),
    mutationCache: new MutationCache({ onError: handleSessionEnd }),
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        // Short, memory-only cache: compliance data is not kept around, and nothing is persisted.
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        // Idempotent reads only; mutations are never retried automatically.
        retry: (count, error) => count < 2 && error instanceof AppError && error.retryable,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(makeClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
