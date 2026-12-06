'use client';

import Link from 'next/link';
import { Check, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { RequestStatusPill } from '@/components/ui/status-badges';
import { StatusPill } from '@/components/ui/status-pill';
import { VENDOR_LABELS } from '@/features/health/labels';
import { useRequestSteps, useRequestStatus, useRetryVerification } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import type { components } from '@/lib/api/schema';
import type { Role } from '@/lib/auth/roles';
import { formatDateTime, shortId } from '@/lib/format/dates';
import { DOCUMENT_LABEL, PHASE_LABEL, STATUS_LABEL, TIER_LABEL } from '@/lib/format/labels';
import dynamic from 'next/dynamic';
import { ProgressTracker } from './progress-tracker';

// Forms, dialogs and validation are only needed once someone acts, so they load on demand.
const EscalateTier = dynamic(() => import('./escalate-dialog').then((m) => m.EscalateTier), {
  ssr: false,
  loading: () => <Skeleton className="h-11 w-40" />,
});
const ManualReviewPanel = dynamic(
  () => import('./manual-review-panel').then((m) => m.ManualReviewPanel),
  { ssr: false, loading: () => <Skeleton className="h-48 w-full max-w-xl" /> },
);
const UploadForm = dynamic(() => import('./upload-form').then((m) => m.UploadForm), {
  ssr: false,
  loading: () => <Skeleton className="h-40 w-full max-w-md" />,
});

type Step = components['schemas']['VerificationStepDto'];

const STEP_TONE = {
  COMPLETED: 'ok',
  FAILED: 'danger',
  TIMED_OUT: 'danger',
  IN_PROGRESS: 'attention',
  PENDING: 'neutral',
  SKIPPED: 'neutral',
} as const;
const STEP_LABEL: Record<Step['status'], string> = {
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  TIMED_OUT: 'Timed out',
  IN_PROGRESS: 'In progress',
  PENDING: 'Pending',
  SKIPPED: 'Skipped',
};

const stepColumns: Column<Step>[] = [
  {
    key: 'provider',
    header: 'Provider',
    cell: (s) =>
      s.vendorType ? (VENDOR_LABELS[s.vendorType.toLowerCase()] ?? s.vendorType) : 'Officer review',
  },
  {
    key: 'status',
    header: 'Result',
    cell: (s) => <StatusPill tone={STEP_TONE[s.status]}>{STEP_LABEL[s.status]}</StatusPill>,
  },
  { key: 'started', header: 'Started', cell: (s) => formatDateTime(s.startedAt) },
  { key: 'completed', header: 'Finished', cell: (s) => formatDateTime(s.completedAt) },
  {
    key: 'detail',
    header: 'Detail',
    cell: (s) =>
      s.errorCode ? (
        <details>
          <summary className="cursor-pointer text-ink-muted">Error code</summary>
          <p className="mt-1 max-w-prose break-words font-mono text-sm">
            {s.errorCode.slice(0, 160)}
          </p>
        </details>
      ) : (
        '—'
      ),
  },
];

export function RequestDetail({ requestId, viewer }: { requestId: string; viewer: Role }) {
  const status = useRequestStatus(requestId);
  const isStaff = viewer === 'compliance_officer' || viewer === 'ops_admin';
  const steps = useRequestSteps(requestId, isStaff);
  const retry = useRetryVerification(requestId);

  if (status.isPending) {
    return (
      <div aria-busy="true" className="space-y-3">
        <span className="sr-only" role="status">
          Loading request
        </span>
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (status.error || !status.data) {
    return (
      <ErrorState
        error={status.error}
        onRetry={() => void status.refetch()}
        title="This request couldn’t be loaded"
      />
    );
  }

  const r = status.data;
  const received = new Set(r.receivedDocuments);
  const hasDocumentStep = r.requiredDocuments.length > 0;
  const missing = r.requiredDocuments.filter((d) => !received.has(d.documentType));
  // Documents are kept per customer, so a returning customer may already have everything on file.
  // Verification only starts on an upload, so in that case a fresh copy is accepted.
  const canUpload =
    (viewer === 'ops_admin' || viewer === 'customer') && r.status === 'DOCUMENTS_PENDING';
  const uploadable = (missing.length > 0 ? missing : r.requiredDocuments).map(
    (d) => d.documentType,
  );
  const canRetry = isStaff && r.phase === 'WAITING_ON_VENDOR';
  const retryError = retry.error ? asAppError(retry.error) : null;
  const needsDecision = viewer === 'compliance_officer' && r.status === 'ESCALATED_TO_MANUAL';

  return (
    <div className="space-y-10">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <RequestStatusPill status={r.status} />
          {PHASE_LABEL[r.phase] !== STATUS_LABEL[r.status] ? (
            <span className="text-ink-muted">{PHASE_LABEL[r.phase]}</span>
          ) : null}
        </div>
        <p className="mt-3 max-w-prose" aria-live="polite">
          {r.customerMessage}
        </p>
        <dl className="mt-4 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
          {isStaff ? (
            <div className="flex gap-2">
              <dt className="text-ink-muted">Customer</dt>
              <dd>
                <Link
                  className="font-mono underline underline-offset-4"
                  href={`/customers/${r.customerId}`}
                >
                  {shortId(r.customerId)}
                </Link>
              </dd>
            </div>
          ) : null}
          <div className="flex gap-2">
            <dt className="text-ink-muted">Tier</dt>
            <dd>{TIER_LABEL[r.tier]}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-muted">Started</dt>
            <dd>{formatDateTime(r.createdAt)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-ink-muted">{r.completedAt ? 'Completed' : 'Expires'}</dt>
            <dd>{formatDateTime(r.completedAt ?? r.expiresAt)}</dd>
          </div>
        </dl>
      </header>

      <section aria-labelledby="progress-h">
        <h2 id="progress-h" className="mb-4 text-lg font-semibold">
          Progress
        </h2>
        <ProgressTracker status={r.status} hasDocumentStep={hasDocumentStep} />
      </section>

      {needsDecision ? <ManualReviewPanel requestId={requestId} /> : null}

      {canRetry ? (
        <section
          aria-labelledby="retry-h"
          className="rounded-surface border border-border bg-surface p-5 sm:p-6"
        >
          <h2 id="retry-h" className="text-lg font-semibold">
            A provider was unavailable
          </h2>
          <p className="mt-1 max-w-prose text-ink-muted">
            Nothing was rejected. Once the provider is back, run verification again; this repeats
            every step, including ones that already passed.
          </p>
          {retryError ? (
            <div className="mt-3">
              <ErrorState error={retryError} title="The retry didn’t go through" />
            </div>
          ) : null}
          <Button
            className="mt-3"
            variant="secondary"
            pending={retry.isPending}
            pendingLabel="Retrying…"
            onClick={() => retry.mutate()}
          >
            Retry verification
          </Button>
        </section>
      ) : null}

      {hasDocumentStep ? (
        <section aria-labelledby="docs-h">
          <h2 id="docs-h" className="text-lg font-semibold">
            Documents
          </h2>
          <ul className="mt-3 space-y-2">
            {r.requiredDocuments.map((d) => {
              const have = received.has(d.documentType);
              return (
                <li key={d.documentType} className="flex items-center gap-2">
                  {have ? (
                    <Check aria-hidden="true" className="size-4 text-verified" />
                  ) : (
                    <Circle aria-hidden="true" className="size-4 text-ink-muted" />
                  )}
                  <span>{DOCUMENT_LABEL[d.documentType]}</span>
                  <span className="text-sm text-ink-muted">
                    {have ? 'Received' : d.mandatory ? 'Needed' : 'Optional'}
                  </span>
                </li>
              );
            })}
          </ul>
          {canUpload ? (
            <div className="mt-6 max-w-md">
              {missing.length === 0 ? (
                <p className="mb-4 text-sm text-ink-muted">
                  The documents from an earlier verification are still on file. Upload a fresh copy
                  to start this verification.
                </p>
              ) : null}
              <UploadForm requestId={requestId} customerId={r.customerId} missing={uploadable} />
            </div>
          ) : null}
        </section>
      ) : null}

      {isStaff && !['REJECTED', 'EXPIRED'].includes(r.status) ? (
        <section aria-labelledby="actions-h">
          <h2 id="actions-h" className="text-lg font-semibold">
            Other actions
          </h2>
          <div className="mt-3">
            <EscalateTier requestId={requestId} customerId={r.customerId} currentTier={r.tier} />
          </div>
        </section>
      ) : null}

      {isStaff ? (
        <section aria-labelledby="steps-h">
          <h2 id="steps-h" className="mb-3 text-lg font-semibold">
            Verification steps
          </h2>
          {steps.isPending ? (
            <Skeleton className="h-24 w-full" />
          ) : steps.error ? (
            <ErrorState
              error={steps.error}
              onRetry={() => void steps.refetch()}
              title="Steps couldn’t be loaded"
            />
          ) : steps.data.length === 0 ? (
            <p className="text-ink-muted">No provider has been called for this request yet.</p>
          ) : (
            <DataTable
              caption="Verification steps"
              columns={stepColumns}
              rows={steps.data}
              rowKey={(s) => s.stepId}
            />
          )}
        </section>
      ) : null}
    </div>
  );
}
