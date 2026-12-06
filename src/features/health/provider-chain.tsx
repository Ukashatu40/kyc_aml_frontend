'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { VENDOR_SHORT } from './labels';
import { useHealth } from './use-health';

type LinkState = 'working' | 'testing' | 'paused' | 'down';

function stateOf(v: { status: string; circuitBreaker: string }): LinkState {
  if (v.circuitBreaker === 'OPEN') return 'paused';
  if (v.status !== 'UP') return 'down';
  return v.circuitBreaker === 'HALF_OPEN' ? 'testing' : 'working';
}

const NODE: Record<LinkState, string> = {
  working: 'border-verified',
  testing: 'border-attention border-dashed',
  paused: 'border-danger',
  down: 'border-danger',
};
const LINK: Record<LinkState, string> = {
  working: 'border-l-2 border-verified',
  testing: 'border-l-2 border-dashed border-attention',
  paused: 'border-l-2 border-dotted border-danger',
  down: 'border-l-2 border-dotted border-danger',
};
const TEXT: Record<LinkState, string> = {
  working: 'Working',
  testing: 'Testing recovery',
  paused: 'Paused: calls are blocked after repeated failures',
  down: 'Not responding',
};

/**
 * The verification providers drawn as links of one chain: solid while a provider works, dashed
 * while its breaker tests recovery, broken when calls are blocked. Each state is also in words.
 */
export function ProviderChain() {
  const { data, error, isPending } = useHealth();

  return (
    <section aria-labelledby="providers-h" className="flex flex-col gap-4">
      <h2 id="providers-h" className="text-[1.0625rem] font-semibold">
        Verification providers
      </h2>
      {isPending ? (
        <div aria-busy="true" className="space-y-3">
          <span className="sr-only" role="status">
            Checking providers
          </span>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : error || !data ? (
        <p role="alert" className="text-sm">
          Provider status is unavailable right now. It refreshes on its own every 30 seconds.
        </p>
      ) : (
        <>
          {data.vendorMode === 'simulated' ? (
            <p className="text-sm text-ink-muted">Simulated: results are scripted.</p>
          ) : null}
          <ol className="m-0 list-none p-0">
            {Object.entries(data.dependencies.vendors ?? {}).map(([key, v], i, all) => {
              const state = stateOf(v);
              return (
                <li key={key} className="grid grid-cols-[1.75rem_1fr] gap-x-3">
                  <span aria-hidden="true" className="flex flex-col items-center">
                    <span
                      className={clsx('mt-1 size-4 rounded-full border-2 bg-surface', NODE[state])}
                    />
                    {i < all.length - 1 ? (
                      <span className={clsx('rail-link min-h-5 flex-1', LINK[state])} />
                    ) : null}
                  </span>
                  <span className="pb-4">
                    <span className="block text-[0.9375rem] font-medium">
                      {VENDOR_SHORT[key] ?? key}
                    </span>
                    <span
                      className={clsx(
                        'block text-sm',
                        state === 'working'
                          ? 'text-ink-muted'
                          : state === 'testing'
                            ? 'text-attention'
                            : 'text-danger',
                      )}
                    >
                      {TEXT[state]}
                      {state === 'working' && v.latencyMs !== undefined
                        ? `, ${v.latencyMs} ms`
                        : ''}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
      <Link
        href="/system"
        className="text-[0.9375rem] font-medium text-primary underline-offset-4 hover:underline"
      >
        Provider details
      </Link>
    </section>
  );
}
