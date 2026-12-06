'use client';

import Link from 'next/link';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusPill } from '@/components/ui/status-pill';
import { Field, inputClass } from '@/components/forms/field';
import { useErasureList } from '@/lib/api/hooks';
import type { components } from '@/lib/api/schema';
import { formatDateTime, shortId } from '@/lib/format/dates';
import { useUrlState } from '@/lib/use-url-state';
import { ERASURE_LABEL, ERASURE_TONE, type ErasureStatus } from './labels';

type Row = components['schemas']['ErasureRecordDto'];

const columns: Column<Row>[] = [
  {
    key: 'request',
    header: 'Request',
    cell: (r) => (
      <Link
        href={`/erasure/${r.requestId}`}
        className="font-mono text-sm underline underline-offset-4"
      >
        {shortId(r.requestId)}
      </Link>
    ),
  },
  {
    key: 'customer',
    header: 'Customer',
    cell: (r) => (
      <Link
        href={`/customers/${r.customerId}`}
        className="font-mono text-sm underline underline-offset-4"
      >
        {shortId(r.customerId)}
      </Link>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    cell: (r) => <StatusPill tone={ERASURE_TONE[r.status]}>{ERASURE_LABEL[r.status]}</StatusPill>,
  },
  {
    key: 'holds',
    header: 'Holds',
    cell: (r) => (r.legalHolds.length ? r.legalHolds.length : 'None'),
  },
  { key: 'date', header: 'Requested', cell: (r) => formatDateTime(r.requestDate) },
];

export function ErasureList() {
  const url = useUrlState();
  const status = url.get('status') as ErasureStatus | '';
  const query = useErasureList({ page: url.page, pageSize: 20, status: status || undefined });

  return (
    <div className="space-y-6">
      <form
        role="search"
        aria-label="Filter erasure requests"
        className="max-w-xs"
        onSubmit={(e) => e.preventDefault()}
      >
        <Field label="Status">
          {(p) => (
            <select
              {...p}
              value={status}
              onChange={(e) => url.set({ status: e.target.value })}
              className={inputClass}
            >
              <option value="">All</option>
              {Object.entries(ERASURE_LABEL).map(([k, v]) => (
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
            Loading erasure requests
          </span>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : query.error ? (
        <ErrorState
          error={query.error}
          onRetry={() => void query.refetch()}
          title="Erasure requests couldn’t be loaded"
        />
      ) : query.data.items.length === 0 ? (
        <EmptyState title={status ? 'No requests with this status' : 'No erasure requests'}>
          {status
            ? 'Choose another status to see more.'
            : 'Requests customers lodge appear here for you to evaluate.'}
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption="Erasure requests"
            columns={columns}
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
