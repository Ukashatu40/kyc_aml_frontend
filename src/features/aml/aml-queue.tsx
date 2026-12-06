'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusPill, type Tone } from '@/components/ui/status-pill';
import { useAmlMatches } from '@/lib/api/hooks';
import type { components } from '@/lib/api/schema';
import { formatDateTime, shortId } from '@/lib/format/dates';
import { useUrlState } from '@/lib/use-url-state';
import dynamic from 'next/dynamic';
import { RevealName } from './reveal';

const BatchClassify = dynamic(
  () => import('./batch-classify-dialog').then((m) => m.BatchClassify),
  { ssr: false, loading: () => <Skeleton className="h-11 w-40" /> },
);
const DisposeDialog = dynamic(() => import('./dispose-dialog').then((m) => m.DisposeDialog), {
  ssr: false,
});

type Match = components['schemas']['AmlMatchDto'];
type Disposition = Match['disposition'];

const VIEWS: Array<{ value: Disposition; label: string }> = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'UNDER_REVIEW', label: 'Needs review' },
  { value: 'ESCALATED', label: 'Escalated' },
  { value: 'CLEARED', label: 'Cleared' },
];

const TONE: Record<Disposition, Tone> = {
  PENDING: 'attention',
  UNDER_REVIEW: 'attention',
  ESCALATED: 'danger',
  CLEARED: 'ok',
};
const LABEL: Record<Disposition, string> = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Needs review',
  ESCALATED: 'Escalated',
  CLEARED: 'Cleared',
};

const EMPTY_TITLE: Record<Disposition, string> = {
  PENDING: 'No matches are waiting',
  UNDER_REVIEW: 'No matches held for review',
  ESCALATED: 'No escalated matches',
  CLEARED: 'No cleared matches yet',
};

const EMPTY: Record<Disposition, string> = {
  PENDING: 'New sanctions screening results appear here as they arrive.',
  UNDER_REVIEW: 'Batch classification sets ambiguous matches aside here.',
  ESCALATED: 'Matches you escalate are kept here with your decision.',
  CLEARED: 'Matches cleared as false positives are kept here.',
};

export function AmlQueue() {
  const url = useUrlState();
  const view = (VIEWS.find((v) => v.value === url.get('disposition'))?.value ??
    'PENDING') as Disposition;
  const [selected, setSelected] = useState<Match | null>(null);
  const query = useAmlMatches({ disposition: view, page: url.page, pageSize: 20 });
  const actionable = view === 'PENDING' || view === 'UNDER_REVIEW';

  const columns: Column<Match>[] = [
    {
      key: 'name',
      header: 'Matched name',
      cell: (m) => <RevealName name={m.matchedName} who={shortId(m.customerId)} />,
    },
    {
      key: 'customer',
      header: 'Customer',
      cell: (m) => (
        <Link
          href={`/customers/${m.customerId}`}
          className="font-mono text-sm underline underline-offset-4"
        >
          {shortId(m.customerId)}
        </Link>
      ),
    },
    { key: 'list', header: 'List', cell: (m) => m.matchedList },
    {
      key: 'confidence',
      header: 'Confidence',
      cell: (m) => `${m.matchConfidence}%`,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (m) => <StatusPill tone={TONE[m.disposition]}>{LABEL[m.disposition]}</StatusPill>,
    },
    { key: 'found', header: 'Found', cell: (m) => formatDateTime(m.createdAt) },
    ...(actionable
      ? [
          {
            key: 'action',
            header: 'Action',
            cell: (m: Match) => (
              <Button
                variant="secondary"
                className="min-h-9 px-3 py-1"
                onClick={() => setSelected(m)}
                aria-label={`Review match for customer ${shortId(m.customerId)}`}
              >
                Review
              </Button>
            ),
          },
        ]
      : [
          {
            key: 'by',
            header: 'Decided',
            cell: (m: Match) => (m.dispositionAt ? formatDateTime(m.dispositionAt) : '—'),
          },
        ]),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="group" aria-label="Show matches that are" className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              type="button"
              aria-pressed={v.value === view}
              onClick={() => url.set({ disposition: v.value === 'PENDING' ? undefined : v.value })}
              className={clsx(
                'min-h-11 rounded-control border px-4 py-2 text-sm font-medium md:min-h-9',
                v.value === view ? 'border-primary bg-primary text-on-primary' : 'border-border',
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
        <BatchClassify />
      </div>

      {query.isPending ? (
        <div aria-busy="true" className="space-y-2">
          <span className="sr-only" role="status">
            Loading matches
          </span>
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : query.error ? (
        <ErrorState
          error={query.error}
          onRetry={() => void query.refetch()}
          title="Matches couldn’t be loaded"
        />
      ) : query.data.items.length === 0 ? (
        <EmptyState title={EMPTY_TITLE[view]}>{EMPTY[view]}</EmptyState>
      ) : (
        <>
          <DataTable
            caption={`${LABEL[view]} sanctions matches`}
            columns={columns}
            rows={query.data.items}
            rowKey={(m) => m.matchId}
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

      <DisposeDialog match={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
