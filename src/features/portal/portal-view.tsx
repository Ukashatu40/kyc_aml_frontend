'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { RequestDetail } from '@/features/requests/request-detail';
import { useErasureList, useRequests, useSubmitErasure } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { formatDate } from '@/lib/format/dates';

/** Plain-language status for the person the data belongs to. */
const ERASURE_FOR_CUSTOMER = {
  RECEIVED: 'Received. A compliance officer will review it.',
  EVALUATING: 'Being reviewed.',
  PARTIALLY_EXECUTED: 'Some of your data has been erased. The rest must be kept for now.',
  SCHEDULED: 'Approved. The rest will be erased once the retention period ends.',
  COMPLETED: 'Done. Your data has been erased.',
  REJECTED: 'We can’t erase your data at the moment.',
} as const;

function VerificationSection() {
  const requests = useRequests({ page: 1, pageSize: 1 });
  if (requests.isPending) return <Skeleton className="h-40 w-full max-w-2xl" />;
  if (requests.error)
    return (
      <ErrorState
        error={requests.error}
        onRetry={() => void requests.refetch()}
        title="Your verification couldn’t be loaded"
      />
    );
  const latest = requests.data.items[0];
  if (!latest) {
    return (
      <EmptyState title="No verification has been started">
        Your lender starts your verification. When they do, you’ll see its progress here and can
        upload any documents it needs.
      </EmptyState>
    );
  }
  return <RequestDetail requestId={latest.requestId} viewer="customer" />;
}

function ErasureSection({ customerId }: { customerId: string }) {
  const mine = useErasureList({ page: 1, pageSize: 5 });
  const submit = useSubmitErasure();
  const [open, setOpen] = useState(false);
  const serverError = submit.error ? asAppError(submit.error) : null;
  const hasOpen =
    mine.data?.items.some((r) => r.status === 'RECEIVED' || r.status === 'EVALUATING') ?? false;

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) submit.reset();
  };

  return (
    <section aria-labelledby="erasure-h">
      <h2 id="erasure-h" className="text-lg font-semibold">
        Your data
      </h2>
      <p className="mt-1 max-w-prose text-ink-muted">
        You can ask for your personal data to be erased. Some records must be kept by law, so a
        request may be approved in full, in part, or not yet.
      </p>

      {mine.data && mine.data.items.length > 0 ? (
        <ul className="mt-4 space-y-3" aria-label="Your erasure requests">
          {mine.data.items.map((r) => (
            <li key={r.requestId} className="border-l-2 border-border pl-4">
              <p className="font-medium">Requested {formatDate(r.requestDate)}</p>
              <p className="text-sm">{ERASURE_FOR_CUSTOMER[r.status]}</p>
              {r.legalHolds.map((h) => (
                <p key={h.reason} className="text-sm text-ink-muted">
                  {h.reason}
                </p>
              ))}
            </li>
          ))}
        </ul>
      ) : null}

      <Button className="mt-4" variant="secondary" disabled={hasOpen} onClick={() => setOpen(true)}>
        Request erasure of my data
      </Button>
      {hasOpen ? (
        <p className="mt-1 text-sm text-ink-muted">You already have a request in progress.</p>
      ) : null}

      <Dialog
        open={open}
        onOpenChange={close}
        title="Request erasure of your data"
        description="A compliance officer reviews every request."
      >
        {submit.isSuccess ? (
          <div role="status" className="space-y-3">
            <p>Your request has been received.</p>
            <blockquote className="border-l-2 border-border pl-3 text-sm">
              {submit.data.customerResponse}
            </blockquote>
            <div className="flex justify-end">
              <Button onClick={() => close(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm">
              If approved, your name and date of birth are anonymised. Records that law requires us
              to keep, such as those under anti-money-laundering rules, are kept until the legal
              period ends. This can’t be undone once it is carried out.
            </p>
            {serverError ? (
              <ErrorState error={serverError} title="Your request didn’t go through" />
            ) : null}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                pending={submit.isPending}
                pendingLabel="Sending…"
                onClick={() => submit.mutate(customerId)}
              >
                Send request
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </section>
  );
}

export function PortalView({ customerId }: { customerId: string }) {
  return (
    <div className="space-y-12">
      <VerificationSection />
      <ErasureSection customerId={customerId} />
    </div>
  );
}
