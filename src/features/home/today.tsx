'use client';

import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { ProviderChain } from '@/features/health/provider-chain';
import { useAmlMatches, useErasureList, useRequests } from '@/lib/api/hooks';
import type { Role } from '@/lib/auth/roles';

interface Count {
  total: number | undefined;
  isPending: boolean;
  error: unknown;
}

interface WorkItem {
  key: string;
  count: Count;
  title: string;
  detail: string;
  href: string;
  action: string;
}

const ONE = { page: 1, pageSize: 1 };

function count(q: { data?: { total: number }; isPending: boolean; error: unknown }): Count {
  return { total: q.data?.total, isPending: q.isPending, error: q.error };
}

/** Officers decide; everything they must decide is counted here. Hooks run for this role only. */
function useOfficerWork(): WorkItem[] {
  const pending = useAmlMatches({ ...ONE, disposition: 'PENDING' });
  const review = useAmlMatches({ ...ONE, disposition: 'UNDER_REVIEW' });
  const manual = useRequests({ ...ONE, status: 'ESCALATED_TO_MANUAL' });
  const erasure = useErasureList({ ...ONE, status: 'RECEIVED' });
  return [
    {
      key: 'aml',
      count: count(pending),
      title: 'Possible sanctions matches',
      detail: 'Screening results to clear or escalate.',
      href: '/queues/aml',
      action: 'Open queue',
    },
    {
      key: 'aml-review',
      count: count(review),
      title: 'Matches held for a closer look',
      detail: 'Ambiguous matches set aside by batch classification.',
      href: '/queues/aml?disposition=UNDER_REVIEW',
      action: 'Review',
    },
    {
      key: 'manual',
      count: count(manual),
      title: 'Verifications waiting for an officer',
      detail: 'Enhanced due diligence and failed checks that need a decision.',
      href: '/queues/reviews',
      action: 'Decide',
    },
    {
      key: 'erasure',
      count: count(erasure),
      title: 'Erasure requests to evaluate',
      detail: 'Check legal holds, then erase what the law allows.',
      href: '/erasure?status=RECEIVED',
      action: 'Evaluate',
    },
  ];
}

/** Operations start and follow verifications; these are the ones that need following up. */
function useOpsWork(): WorkItem[] {
  const docs = useRequests({ ...ONE, status: 'DOCUMENTS_PENDING' });
  const vendor = useRequests({ ...ONE, status: 'VENDOR_CALLBACK_AWAITED' });
  const reverify = useRequests({ ...ONE, status: 'RE_VERIFICATION_REQUIRED' });
  return [
    {
      key: 'reverify',
      count: count(reverify),
      title: 'Customers due for re-verification',
      detail: 'Their last verification has lapsed; start a new one.',
      href: '/requests?status=RE_VERIFICATION_REQUIRED',
      action: 'Open list',
    },
    {
      key: 'docs',
      count: count(docs),
      title: 'Waiting for customer documents',
      detail: 'Nothing to do unless a customer asks for help.',
      href: '/requests?status=DOCUMENTS_PENDING',
      action: 'Open list',
    },
    {
      key: 'vendor',
      count: count(vendor),
      title: 'Waiting for a provider to answer',
      detail: 'These resume on their own when the provider responds.',
      href: '/requests?status=VENDOR_CALLBACK_AWAITED',
      action: 'Open list',
    },
  ];
}

function headline(role: Role, items: WorkItem[]): string {
  if (items.some((i) => i.count.isPending)) return 'Today';
  if (items.some((i) => i.count.error)) return 'Here is what is waiting';
  if (role === 'ops_admin') {
    const n = items[0]?.count.total ?? 0;
    if (n === 0) return 'No customers are due for re-verification';
    return n === 1
      ? '1 customer is due for re-verification'
      : `${n} customers are due for re-verification`;
  }
  const n = items.reduce((sum, i) => sum + (i.count.total ?? 0), 0);
  if (n === 0) return 'Nothing is waiting for you';
  return n === 1 ? '1 decision is waiting for you' : `${n} decisions are waiting for you`;
}

function WorkRow({ item }: { item: WorkItem }) {
  const { total, isPending, error } = item.count;
  return (
    <li>
      <Link
        href={item.href}
        className="group grid grid-cols-[3.5rem_1fr] items-center gap-x-4 gap-y-1 border-b border-border py-5 sm:grid-cols-[4rem_1fr_auto]"
      >
        <span className="text-[2rem] leading-none font-semibold sm:text-[2.5rem]">
          {isPending ? (
            <Skeleton className="h-9 w-10" />
          ) : error ? (
            <span className="text-ink-muted">–</span>
          ) : (
            <span className={total === 0 ? 'text-ink-muted' : undefined}>{total}</span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-[1.0625rem] font-medium sm:text-lg">{item.title}</span>
          <span className="block text-[0.9375rem] text-ink-muted">
            {error ? 'Couldn’t count these just now. Open the list to see them.' : item.detail}
          </span>
        </span>
        <span className="col-start-2 text-[0.9375rem] font-medium text-primary group-hover:underline sm:col-start-3">
          {item.action}
        </span>
      </Link>
    </li>
  );
}

function TodayView({ userRole, items }: { userRole: Role; items: WorkItem[] }) {
  const loading = items.some((i) => i.count.isPending);
  return (
    <div className="grid gap-x-6 gap-y-12 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <h1 className="text-display font-semibold text-balance">{headline(userRole, items)}</h1>
        <ul aria-busy={loading || undefined} className="mt-8 border-t border-border">
          {items.map((item) => (
            <WorkRow key={item.key} item={item} />
          ))}
        </ul>
      </div>
      <div className="lg:col-span-4 lg:col-start-9 lg:pt-3">
        <ProviderChain />
      </div>
    </div>
  );
}

function OfficerToday() {
  return <TodayView userRole="compliance_officer" items={useOfficerWork()} />;
}
function OpsToday() {
  return <TodayView userRole="ops_admin" items={useOpsWork()} />;
}

export function Today({ userRole }: { userRole: Role }) {
  return userRole === 'compliance_officer' ? <OfficerToday /> : <OpsToday />;
}
