'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { RequestStatusPill } from '@/components/ui/status-badges';
import { Field, inputClass } from '@/components/forms/field';
import { useCustomers } from '@/lib/api/hooks';
import type { components } from '@/lib/api/schema';
import { useUrlState } from '@/lib/use-url-state';
import { formatDate, shortId } from '@/lib/format/dates';
import {
  JURISDICTION_LABEL,
  STATUS_LABEL,
  TIER_LABEL,
  type KycTier,
  type VerificationStatus,
} from '@/lib/format/labels';

type Customer = components['schemas']['CustomerSummaryDto'];
const PAGE_SIZE = 20;

const columns: Column<Customer>[] = [
  {
    key: 'id',
    header: 'Customer',
    cell: (c) => (
      <Link href={`/customers/${c.customerId}`} className="underline underline-offset-4">
        {c.externalId}
        <span className="ml-2 font-mono text-sm font-normal text-ink-muted">
          {shortId(c.customerId)}
        </span>
      </Link>
    ),
  },
  { key: 'jurisdiction', header: 'Jurisdiction', cell: (c) => JURISDICTION_LABEL[c.jurisdiction] },
  { key: 'tier', header: 'Tier', cell: (c) => TIER_LABEL[c.kycTier] },
  { key: 'status', header: 'Status', cell: (c) => <RequestStatusPill status={c.kycStatus} /> },
  {
    key: 'risk',
    header: 'Risk score',
    cell: (c) => <span className="font-mono">{c.riskScore}</span>,
  },
  { key: 'verified', header: 'Last verified', cell: (c) => formatDate(c.lastVerifiedAt) },
];

export function CustomersList() {
  const url = useUrlState();
  const q = url.get('q');
  const jurisdiction = url.get('jurisdiction') as Customer['jurisdiction'] | '';
  const tier = url.get('tier') as KycTier | '';
  const status = url.get('status') as VerificationStatus | '';

  // The search box edits local state at once and updates the URL (and so the query) 300 ms later.
  const [draft, setDraft] = useState(q);
  useEffect(() => {
    if (draft === q) return;
    const t = setTimeout(() => url.set({ q: draft.trim() }), 300);
    return () => clearTimeout(t);
  }, [draft, q, url]);

  const query = useCustomers({
    page: url.page,
    pageSize: PAGE_SIZE,
    q: q || undefined,
    jurisdiction: jurisdiction || undefined,
    tier: tier || undefined,
    status: status || undefined,
  });

  const filtered = Boolean(q || jurisdiction || tier || status);

  return (
    <div className="space-y-6">
      <form
        role="search"
        aria-label="Filter customers"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => e.preventDefault()}
      >
        <Field label="Search by customer reference" hint="The reference your platform uses">
          {(p) => (
            <input
              {...p}
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className={inputClass}
              autoComplete="off"
            />
          )}
        </Field>
        <Field label="Jurisdiction">
          {(p) => (
            <select
              {...p}
              value={jurisdiction}
              onChange={(e) => url.set({ jurisdiction: e.target.value })}
              className={inputClass}
            >
              <option value="">All</option>
              {Object.entries(JURISDICTION_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          )}
        </Field>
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
      </form>

      {query.isPending ? (
        <div aria-busy="true" className="space-y-2">
          <span className="sr-only" role="status">
            Loading customers
          </span>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : query.error ? (
        <ErrorState
          error={query.error}
          onRetry={() => void query.refetch()}
          title="Customers couldn’t be loaded"
        />
      ) : query.data.items.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No customers match these filters"
            action={
              <button
                type="button"
                className="underline underline-offset-4"
                onClick={() => {
                  setDraft('');
                  url.set({ q: '', jurisdiction: '', tier: '', status: '' });
                }}
              >
                Clear filters
              </button>
            }
          >
            Try a different reference or remove a filter.
          </EmptyState>
        ) : (
          <EmptyState title="There are no customers yet">
            Customers appear here once your platform creates them.
          </EmptyState>
        )
      ) : (
        <>
          <DataTable
            caption="Customers"
            columns={columns}
            rows={query.data.items}
            rowKey={(c) => c.customerId}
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
