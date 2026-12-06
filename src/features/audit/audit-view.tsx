'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusPill } from '@/components/ui/status-pill';
import { Field, inputClass } from '@/components/forms/field';
import { useAuditTrail, useChainVerify } from '@/lib/api/hooks';
import { shortId } from '@/lib/format/dates';
import { useUrlState } from '@/lib/use-url-state';
import { ChainRail } from './chain-rail';

const PAGE_SIZE = 20;

function startOfDay(date: string) {
  return date ? new Date(`${date}T00:00:00.000Z`).toISOString() : undefined;
}
function endOfDay(date: string) {
  return date ? new Date(`${date}T23:59:59.999Z`).toISOString() : undefined;
}

export function AuditView({ customerId }: { customerId: string }) {
  const url = useUrlState();
  const eventType = url.get('eventType');
  const actorId = url.get('actorId');
  const dateFrom = url.get('dateFrom');
  const dateTo = url.get('dateTo');
  const [verifyRequested, setVerifyRequested] = useState(false);

  const trail = useAuditTrail(customerId, {
    page: url.page,
    pageSize: PAGE_SIZE,
    eventType: eventType || undefined,
    actorId: actorId || undefined,
    dateFrom: startOfDay(dateFrom),
    dateTo: endOfDay(dateTo),
  });
  const verify = useChainVerify(customerId, verifyRequested);
  const filtered = Boolean(eventType || actorId || dateFrom || dateTo);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <aside
        aria-label="Chain check and filters"
        className="space-y-8 lg:order-2 lg:sticky lg:top-4"
      >
        <section aria-labelledby="verify-h">
          <h2 id="verify-h" className="text-lg font-semibold">
            Chain check
          </h2>
          <p className="mt-1 max-w-prose text-ink-muted">
            Each event records the fingerprint of the one before it. Checking walks the customer’s
            whole trail and looks for a break.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <Button
              variant="secondary"
              pending={verify.isFetching}
              pendingLabel="Checking…"
              onClick={() => (verifyRequested ? void verify.refetch() : setVerifyRequested(true))}
            >
              {verifyRequested ? 'Check again' : 'Check the chain'}
            </Button>
            <div aria-live="polite">
              {verify.data ? (
                verify.data.valid ? (
                  <StatusPill tone="ok">No break detected in the covered fields</StatusPill>
                ) : (
                  <StatusPill tone="danger">Chain break detected</StatusPill>
                )
              ) : verify.error ? (
                <StatusPill tone="attention">Could not be checked</StatusPill>
              ) : null}
            </div>
          </div>
          {verify.error ? (
            <div className="mt-3">
              <ErrorState
                error={verify.error}
                onRetry={() => void verify.refetch()}
                title="The chain couldn’t be checked"
              />
            </div>
          ) : null}
          {verify.data && !verify.data.valid && verify.data.brokenAtEventId ? (
            <p className="mt-3 text-sm">
              The check failed at event{' '}
              <span className="font-mono">{shortId(verify.data.brokenAtEventId)}</span>. Investigate
              before relying on this trail.
            </p>
          ) : null}
          <details className="mt-4 max-w-prose text-sm">
            <summary className="cursor-pointer font-medium">What this check covers</summary>
            <p className="mt-2 text-ink-muted">
              The fingerprint covers each event’s identifier, type, details, time and the previous
              fingerprint. It does not cover who acted, the customer, or the request reference. A
              passing check means no break was found in those fields; it is not proof that nothing
              else was altered.
            </p>
          </details>
        </section>

        <section aria-labelledby="filter-h">
          <details open={filtered} className="group">
            <summary id="filter-h" className="cursor-pointer text-lg font-semibold">
              Filter events
            </summary>
            <form
              role="search"
              aria-label="Filter events"
              className="mt-3 space-y-4"
              key={`${eventType}|${actorId}|${dateFrom}|${dateTo}`}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                url.set({
                  eventType: String(f.get('eventType')).trim(),
                  actorId: String(f.get('actorId')).trim(),
                  dateFrom: String(f.get('dateFrom')),
                  dateTo: String(f.get('dateTo')),
                });
              }}
            >
              <Field label="Event type" hint="Exact, e.g. AmlAlertCleared">
                {(p) => (
                  <input
                    {...p}
                    name="eventType"
                    defaultValue={eventType}
                    className={inputClass}
                    autoComplete="off"
                  />
                )}
              </Field>
              <Field label="Actor" hint="Who acted">
                {(p) => (
                  <input
                    {...p}
                    name="actorId"
                    defaultValue={actorId}
                    className={inputClass}
                    autoComplete="off"
                  />
                )}
              </Field>
              <Field label="From">
                {(p) => (
                  <input
                    {...p}
                    name="dateFrom"
                    type="date"
                    defaultValue={dateFrom}
                    className={inputClass}
                  />
                )}
              </Field>
              <Field label="To">
                {(p) => (
                  <input
                    {...p}
                    name="dateTo"
                    type="date"
                    defaultValue={dateTo}
                    className={inputClass}
                  />
                )}
              </Field>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" variant="secondary">
                  Apply filters
                </Button>
                {filtered ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      url.set({ eventType: '', actorId: '', dateFrom: '', dateTo: '' })
                    }
                  >
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </form>
          </details>
        </section>
      </aside>
      <div className="space-y-8 lg:order-1">
        <section aria-labelledby="events-h">
          <h2 id="events-h" className="text-lg font-semibold">
            Events
          </h2>

          <div className="mt-6">
            {trail.isPending ? (
              <div aria-busy="true" className="space-y-3">
                <span className="sr-only" role="status">
                  Loading audit events
                </span>
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : trail.error ? (
              <ErrorState
                error={trail.error}
                onRetry={() => void trail.refetch()}
                title="The audit trail couldn’t be loaded"
              />
            ) : trail.data.events.length === 0 ? (
              <EmptyState
                title={filtered ? 'No events match these filters' : 'No events recorded yet'}
              >
                {filtered
                  ? 'Widen the dates or remove a filter.'
                  : 'Events appear here as soon as anything happens for this customer.'}
              </EmptyState>
            ) : (
              <div className="space-y-6">
                <ChainRail events={trail.data.events} verdict={verify.data} />
                <Pagination
                  page={trail.data.page}
                  pageSize={trail.data.pageSize}
                  total={trail.data.eventCount}
                  onPage={(page) => url.set({ page })}
                />
              </div>
            )}
          </div>
        </section>

        <p className="text-sm">
          <Link className="underline underline-offset-4" href={`/customers/${customerId}`}>
            Back to the customer
          </Link>
        </p>
      </div>
    </div>
  );
}
