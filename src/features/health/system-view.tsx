'use client';

import { format } from 'date-fns';
import { StatusPill } from '@/components/ui/status-pill';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { CIRCUIT_COPY, OVERALL, VENDOR_LABELS, circuitTone } from './labels';
import { useHealth } from './use-health';

/**
 * Vendor and dependency health. `showOperatorDetail` is true only for signed-in staff: the health
 * endpoint is public, and its per-vendor error text is operator-facing, so it is withheld from
 * everyone else.
 */
export function SystemView({ showOperatorDetail }: { showOperatorDetail: boolean }) {
  const { data, error, isPending, refetch, dataUpdatedAt, isFetching } = useHealth();

  if (isPending) {
    return (
      <div aria-busy="true" aria-live="polite" className="space-y-3">
        <span className="sr-only">Loading system status</span>
        <Skeleton className="h-8 w-64" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }
  if (error || !data) {
    return (
      <ErrorState error={error} onRetry={() => void refetch()} title="Status is unavailable" />
    );
  }

  const overall = OVERALL[data.status] ?? { tone: 'neutral' as const, text: data.status };
  const vendors = Object.entries(data.dependencies.vendors ?? {});
  const db = data.dependencies.database;

  return (
    <div className="space-y-8">
      <div aria-live="polite" className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <StatusPill tone={overall.tone}>{overall.text}</StatusPill>
        <p className="text-sm text-ink-muted">
          Updated{' '}
          <time dateTime={new Date(dataUpdatedAt).toISOString()}>
            {format(dataUpdatedAt, 'HH:mm:ss')}
          </time>
          {isFetching ? ' · refreshing' : ' · refreshes every 15 seconds'}
        </p>
      </div>

      <section aria-labelledby="providers-heading">
        <h2 id="providers-heading" className="text-lg font-semibold">
          Verification providers
        </h2>
        <p className="mt-1 max-w-prose text-sm text-ink-muted">
          {data.vendorMode === 'simulated'
            ? 'These are simulated: scripted stand-ins, not live integrations.'
            : 'Provider connections are not configured in this deployment.'}
        </p>
        <table role="table" className="mt-4 w-full border-collapse text-left max-md:block">
          <caption className="sr-only">Verification provider status</caption>
          <thead className="max-md:sr-only">
            <tr role="row" className="border-b border-border text-sm text-ink-muted">
              <th role="columnheader" scope="col" className="py-2 pr-4 font-medium">
                Provider
              </th>
              <th role="columnheader" scope="col" className="py-2 pr-4 font-medium">
                Status
              </th>
              <th role="columnheader" scope="col" className="py-2 pr-4 font-medium">
                Circuit breaker
              </th>
              <th role="columnheader" scope="col" className="py-2 font-medium">
                Response time
              </th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {vendors.map(([key, v]) => (
              <tr
                role="row"
                key={key}
                className="border-b border-border max-md:grid max-md:gap-1 max-md:py-3"
              >
                <th role="rowheader" scope="row" className="py-3 pr-4 font-medium max-md:py-0">
                  {VENDOR_LABELS[key] ?? key}
                </th>
                <td className="py-3 pr-4 max-md:py-0">
                  <StatusPill tone={v.status === 'UP' ? 'ok' : 'danger'}>
                    {v.status === 'UP' ? 'Up' : 'Down'}
                  </StatusPill>
                </td>
                <td className="py-3 pr-4 max-md:py-0">
                  <StatusPill tone={circuitTone(v.circuitBreaker)}>
                    {CIRCUIT_COPY[v.circuitBreaker]}
                  </StatusPill>
                </td>
                <td className="py-3 font-mono text-sm max-md:py-0">
                  {v.latencyMs === undefined ? '—' : `${v.latencyMs} ms`}
                  {showOperatorDetail && v.error ? (
                    <details className="mt-1 font-sans">
                      <summary className="cursor-pointer text-ink-muted">Operator detail</summary>
                      <p className="mt-1 max-w-prose break-words text-sm">{v.error}</p>
                    </details>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="db-heading">
        <h2 id="db-heading" className="text-lg font-semibold">
          Database
        </h2>
        <p className="mt-2 flex flex-wrap items-center gap-3">
          <StatusPill tone={db?.status === 'UP' ? 'ok' : 'danger'}>
            {db?.status === 'UP' ? 'Up' : 'Down'}
          </StatusPill>
          {db?.latencyMs !== undefined ? (
            <span className="font-mono text-sm">{db.latencyMs} ms</span>
          ) : null}
        </p>
      </section>
    </div>
  );
}
