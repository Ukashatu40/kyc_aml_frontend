'use client';

import Link from 'next/link';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { RequestStatusPill } from '@/components/ui/status-badges';
import { Field, inputClass } from '@/components/forms/field';
import { useRequests } from '@/lib/api/hooks';
import type { components } from '@/lib/api/schema';
import { useUrlState } from '@/lib/use-url-state';
import { formatDateTime, shortId } from '@/lib/format/dates';
import {
  STATUS_LABEL,
  TIER_LABEL,
  type KycTier,
  type VerificationStatus,
} from '@/lib/format/labels';

type Row = components['schemas']['KycRequestSummaryDto'];
const PAGE_SIZE = 20;

function buildColumns(showCustomer: boolean): Column<Row>[] {
  return [
    {
      key: 'request',
      header: 'Request',
      cell: (r) => (
        <Link
          href={`/requests/${r.requestId}`}
          className="font-mono text-sm underline underline-offset-4"
        >
          {shortId(r.requestId)}
        </Link>
      ),
    },
    ...(showCustomer
      ? [
          {
            key: 'customer',
            header: 'Customer',
            cell: (r: Row) => (
              <Link
                href={`/customers/${r.customerId}`}
                className="font-mono text-sm underline underline-offset-4"
              >
                {shortId(r.customerId)}
              </Link>
            ),
          },
        ]
      : []),
    { key: 'tier', header: 'Tier', cell: (r) => TIER_LABEL[r.tier] },
    { key: 'status', header: 'Status', cell: (r) => <RequestStatusPill status={r.status} /> },
    { key: 'started', header: 'Started', cell: (r) => formatDateTime(r.createdAt) },
    { key: 'completed', header: 'Completed', cell: (r) => formatDateTime(r.completedAt) },
  ];
}

/** `customerId` pins the list to one customer (used on the customer page) and hides that column. */
export function RequestsList({
  customerId,
  fixedStatus,
}: {
  customerId?: string;
  /** Pins the list to one status (the review queue) and hides the status filter. */
  fixedStatus?: VerificationStatus;
}) {
  const url = useUrlState();
  const tier = url.get('tier') as KycTier | '';
  const status = fixedStatus ?? (url.get('status') as VerificationStatus | '');
  const query = useRequests({
    page: url.page,
    pageSize: PAGE_SIZE,
    customerId,
    tier: tier || undefined,
    status: status || undefined,
  });
  const filtered = Boolean(tier || (status && !fixedStatus));

  return (
    <div className="space-y-6">
      <form
        role="search"
        aria-label="Filter requests"
        className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl"
        onSubmit={(e) => e.preventDefault()}
      >
        {fixedStatus ? null : (
          <Field label="Status">
            {(p) => (
              <select
                {...p}
                value={status}
                onChange={(e) => url.set({ status: e.target.value })}
                className={inputClass}
              >
                <option value="">All</option>
                {Object.entries(STATUS_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <Field label="Tier">
          {(p) => (
            <select
              {...p}
              value={tier}
              onChange={(e) => url.set({ tier: e.target.value })}
              className={inputClass}
            >
              <option value="">All</option>
              {Object.entries(TIER_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          )}
        </Field>
      </form>

      {query.isPending ? (
        <div aria-busy="true" className="space-y-2">
          <span className="sr-only" role="status">
            Loading requests
          </span>
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : query.error ? (
        <ErrorState
          error={query.error}
          onRetry={() => void query.refetch()}
          title="Requests couldn’t be loaded"
        />
      ) : query.data.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'No requests match these filters' : 'No verification requests yet'}
        >
          {filtered
            ? 'Remove a filter to see more.'
            : 'A request is created when a verification is started for a customer.'}
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption="Verification requests"
            columns={buildColumns(!customerId)}
            rows={query.data.items}
            rowKey={(r) => r.requestId}
            busy={query.isPlaceholderData}
          />
          <Pagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onPage={(page) => url.set({ page })}
          />
        </>
      )}
    </div>
  );
}
