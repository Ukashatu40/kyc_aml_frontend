'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusPill } from '@/components/ui/status-pill';
import { Field, inputClass } from '@/components/forms/field';
import { useErasure, useExecuteErasure } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { formatDate, formatDateTime, shortId } from '@/lib/format/dates';
import { ERASURE_LABEL, ERASURE_TONE, HOLD_LABEL, WHAT_ERASURE_DOES } from './labels';

const CONFIRM_WORD = 'ERASE';

function Categories({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">None</p>
      ) : (
        <ul className="mt-1 list-disc pl-5 text-sm">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ErasureDetail({ requestId }: { requestId: string }) {
  const { data: r, error, isPending, refetch } = useErasure(requestId);
  const execute = useExecuteErasure(requestId);
  const [open, setOpen] = useState(false);
  const [holds, setHolds] = useState({
    hasActiveLoans: false,
    hasOpenInvestigations: false,
    hasPendingLitigation: false,
  });
  const [ended, setEnded] = useState('');
  const [typed, setTyped] = useState('');
  const serverError = execute.error ? asAppError(execute.error) : null;

  if (isPending) return <Skeleton className="h-40 w-full max-w-2xl" />;
  if (error || !r)
    return (
      <ErrorState
        error={error}
        onRetry={() => void refetch()}
        title="This request couldn’t be loaded"
      />
    );

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setTyped('');
      execute.reset();
    }
  };

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center gap-3">
        <StatusPill tone={ERASURE_TONE[r.status]}>{ERASURE_LABEL[r.status]}</StatusPill>
        <p className="text-sm text-ink-muted">
          Requested {formatDateTime(r.requestDate)} for customer{' '}
          <Link
            href={`/customers/${r.customerId}`}
            className="font-mono underline underline-offset-4"
          >
            {shortId(r.customerId)}
          </Link>
        </p>
      </header>

      <section aria-labelledby="holds-h">
        <h2 id="holds-h" className="text-lg font-semibold">
          Legal holds
        </h2>
        {r.legalHolds.length === 0 ? (
          <p className="mt-2 text-ink-muted">
            {r.status === 'RECEIVED' ? 'Not evaluated yet.' : 'No holds apply.'}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {r.legalHolds.map((h) => (
              <li
                key={`${h.holdType}-${h.reason}`}
                className="rounded-control border border-border bg-surface p-4"
              >
                <p className="font-medium">{HOLD_LABEL[h.holdType]}</p>
                <p className="text-sm text-ink-muted">{h.reason}</p>
                <p className="text-sm text-ink-muted">
                  {h.expiryDate ? `Until ${formatDate(h.expiryDate)}` : 'No end date'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {r.status !== 'RECEIVED' ? (
        <section aria-labelledby="cats-h">
          <h2 id="cats-h" className="text-lg font-semibold">
            Data categories
          </h2>
          <div className="mt-3 grid gap-6 sm:grid-cols-2">
            <Categories title="Eligible for erasure" items={r.eligibleDataCategories} />
            <Categories title="Anonymised" items={r.anonymisedDataCategories ?? []} />
          </div>
          {r.scheduledCompletionDate ? (
            <p className="mt-3 text-sm">
              Remaining erasure scheduled for {formatDate(r.scheduledCompletionDate)}.
            </p>
          ) : null}
        </section>
      ) : (
        <section
          aria-labelledby="exec-h"
          className="rounded-surface border border-border bg-surface p-5 sm:p-6"
        >
          <h2 id="exec-h" className="text-lg font-semibold">
            Evaluate and execute
          </h2>
          <p className="mt-1 max-w-prose text-ink-muted">
            Tell us which holds apply to this customer. The system adds any statutory retention
            itself. {WHAT_ERASURE_DOES}
          </p>
          <Button className="mt-4" onClick={() => setOpen(true)}>
            Evaluate request
          </Button>
        </section>
      )}

      <Dialog
        open={open}
        onOpenChange={close}
        title="Evaluate this erasure request"
        description={WHAT_ERASURE_DOES}
      >
        {execute.isSuccess ? (
          <div role="status" className="space-y-3">
            <p className="font-medium">{execute.data.status.replaceAll('_', ' ').toLowerCase()}</p>
            <blockquote className="border-l-2 border-border pl-3 text-sm">
              {execute.data.customerResponse}
            </blockquote>
            <p className="text-sm text-ink-muted">That wording is what the customer is told.</p>
            <div className="flex justify-end">
              <Button onClick={() => close(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <fieldset>
              <legend className="text-sm font-medium">Holds that apply</legend>
              {(
                [
                  ['hasActiveLoans', 'The customer has an active loan'],
                  ['hasOpenInvestigations', 'There is an open investigation'],
                  ['hasPendingLitigation', 'There is pending litigation'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="mt-2 flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-5 accent-primary"
                    checked={holds[key]}
                    onChange={(e) => setHolds({ ...holds, [key]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <Field
              label="Relationship ended on"
              hint="Sets how long statutory retention runs. Leave empty if the relationship is still active."
            >
              {(p) => (
                <input
                  {...p}
                  type="date"
                  value={ended}
                  onChange={(e) => setEnded(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
            <div className="border-l-2 border-danger pl-4">
              <p className="text-sm">Anonymising a name and date of birth can’t be undone.</p>
              <div className="mt-3">
                <Field label={`Type ${CONFIRM_WORD} to confirm`}>
                  {(p) => (
                    <input
                      {...p}
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      className={inputClass}
                      autoComplete="off"
                      spellCheck={false}
                    />
                  )}
                </Field>
              </div>
            </div>
            {serverError ? (
              <ErrorState error={serverError} title="The request couldn’t be executed" />
            ) : null}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                disabled={typed.trim().toUpperCase() !== CONFIRM_WORD}
                pending={execute.isPending}
                pendingLabel="Executing…"
                onClick={() =>
                  execute.mutate({
                    customerId: r.customerId,
                    requestId: r.requestId,
                    ...holds,
                    ...(ended
                      ? { relationshipEndDate: new Date(`${ended}T00:00:00.000Z`).toISOString() }
                      : {}),
                  })
                }
              >
                Execute erasure
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
