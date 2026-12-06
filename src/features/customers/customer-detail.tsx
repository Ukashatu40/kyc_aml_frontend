'use client';

import Link from 'next/link';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { RequestStatusPill } from '@/components/ui/status-badges';
import { useCustomer } from '@/lib/api/hooks';
import type { Role } from '@/lib/auth/roles';
import { formatDate } from '@/lib/format/dates';
import { JURISDICTION_LABEL, TIER_LABEL } from '@/lib/format/labels';
import { RequestsList } from '@/features/requests/requests-list';
import { RiskPanel } from '@/features/risk/risk-panel';

export function CustomerDetail({ customerId, viewer }: { customerId: string; viewer: Role }) {
  const { data: c, error, isPending, refetch } = useCustomer(customerId);

  if (isPending) {
    return (
      <div aria-busy="true" className="space-y-3">
        <span className="sr-only" role="status">
          Loading customer
        </span>
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (error || !c)
    return (
      <ErrorState
        error={error}
        onRetry={() => void refetch()}
        title="This customer couldn’t be loaded"
      />
    );

  const facts: Array<[string, React.ReactNode]> = [
    ['Reference', c.externalId],
    [
      'Customer ID',
      <span key="id" className="font-mono text-sm">
        {c.customerId}
      </span>,
    ],
    ['Jurisdiction', JURISDICTION_LABEL[c.jurisdiction]],
    ['Current tier', TIER_LABEL[c.kycTier]],
    ['Verification', <RequestStatusPill key="s" status={c.kycStatus} />],
    [
      'Risk score',
      <span key="r" className="font-mono">
        {c.riskScore}
      </span>,
    ],
    ['Last verified', formatDate(c.lastVerifiedAt)],
    ['Next review due', formatDate(c.nextVerificationDue)],
    ...(c.ckycKin
      ? ([
          [
            'CKYC number',
            <span key="k" className="font-mono">
              {c.ckycKin}
            </span>,
          ],
        ] as Array<[string, React.ReactNode]>)
      : []),
  ];

  return (
    <div className="space-y-10">
      <section aria-labelledby="facts-h">
        <h2 id="facts-h" className="text-lg font-semibold">
          Overview
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Names and dates of birth are not shown anywhere in this console.
        </p>
        <dl className="mt-4 grid max-w-3xl gap-x-10 gap-y-2 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-3 border-b border-border py-2">
              <dt className="w-32 shrink-0 text-ink-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4">
          <Link href={`/audit/${c.customerId}`} className="underline underline-offset-4">
            View audit trail
          </Link>
        </p>
        {viewer === 'ops_admin' ? (
          <p className="mt-6">
            <Link
              href={`/requests/new?customerId=${c.customerId}`}
              className="inline-flex min-h-11 items-center rounded-control bg-primary px-4 py-2 font-medium text-on-primary md:min-h-10"
            >
              Start verification
            </Link>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="risk-h">
        <h2 id="risk-h" className="mb-4 text-lg font-semibold">
          Risk
        </h2>
        <RiskPanel customerId={c.customerId} />
      </section>

      <section aria-labelledby="reqs-h">
        <h2 id="reqs-h" className="mb-4 text-lg font-semibold">
          Verification requests
        </h2>
        <RequestsList customerId={c.customerId} />
      </section>
    </div>
  );
}
