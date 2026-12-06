'use client';

import { zodResolver } from '@/lib/forms/resolver';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { CountedTextarea } from '@/components/forms/counted-textarea';
import { Field } from '@/components/forms/field';
import { useManualReview } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';

/** Matches the backend's minimum for any decision that must stand up to an audit. */
export const MIN_JUSTIFICATION = 50;

const schema = z.object({
  decision: z.enum(['APPROVE', 'REJECT'], { message: 'Choose approve or reject.' }),
  justification: z
    .string()
    .trim()
    .min(
      MIN_JUSTIFICATION,
      `Write at least ${MIN_JUSTIFICATION} characters explaining the decision.`,
    ),
});
type FormValues = z.infer<typeof schema>;

const OUTCOME = {
  APPROVE: 'Approve: the customer becomes verified',
  REJECT: 'Reject: the verification is rejected',
} as const;

/**
 * The officer's decision on a request held for manual review. The decision is final and goes into
 * the audit trail with the justification, so it needs a deliberate second step.
 */
export function ManualReviewPanel({ requestId }: { requestId: string }) {
  const review = useManualReview(requestId);
  const [pending, setPending] = useState<FormValues | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { justification: '' },
  });
  const { errors } = form.formState;
  const justification = useWatch({ control: form.control, name: 'justification' }) ?? '';
  const serverError = review.error ? asAppError(review.error) : null;

  return (
    <section
      aria-labelledby="review-h"
      className="rounded-surface border border-border bg-surface p-5 sm:p-6"
    >
      <h2 id="review-h" className="text-lg font-semibold">
        Officer decision
      </h2>
      <p className="mt-1 max-w-prose text-ink-muted">
        This request needs a compliance officer to decide. Review the verification steps below and
        the customer’s record first. Your decision is final and is recorded in the audit trail with
        your justification.
      </p>

      <form
        onSubmit={form.handleSubmit((v) => setPending(v))}
        noValidate
        className="mt-4 max-w-xl space-y-4"
      >
        <fieldset>
          <legend className="text-sm font-medium">Decision</legend>
          <div className="mt-2 space-y-2">
            {(['APPROVE', 'REJECT'] as const).map((d) => (
              <label key={d} className="flex items-center gap-3">
                <input
                  type="radio"
                  value={d}
                  className="size-4 accent-primary"
                  {...form.register('decision')}
                />
                <span>{OUTCOME[d]}</span>
              </label>
            ))}
          </div>
          {errors.decision ? (
            <p className="mt-1 text-sm text-danger">{errors.decision.message}</p>
          ) : null}
        </fieldset>

        <Field
          label="Justification"
          error={errors.justification?.message ?? serverError?.fieldErrors.justification}
        >
          {(p) => (
            <CountedTextarea
              {...p}
              {...form.register('justification')}
              length={justification.trim().length}
              min={MIN_JUSTIFICATION}
              countId="review-count"
            />
          )}
        </Field>

        {serverError && !pending ? (
          <ErrorState error={serverError} title="The decision wasn’t recorded" />
        ) : null}
        <Button type="submit" variant="secondary">
          Review decision
        </Button>
      </form>

      <Dialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={
          pending?.decision === 'APPROVE'
            ? 'Approve this verification?'
            : 'Reject this verification?'
        }
        description="This can’t be undone."
      >
        <p className="text-sm">
          {pending?.decision === 'APPROVE'
            ? 'The customer will be marked verified.'
            : 'The verification will be rejected and the customer notified.'}
        </p>
        <blockquote className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap border-l-2 border-border pl-3 text-sm text-ink-muted">
          {pending?.justification}
        </blockquote>
        {serverError ? (
          <div className="mt-4">
            <ErrorState error={serverError} title="The decision wasn’t recorded" />
          </div>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => setPending(null)}>
            Go back
          </Button>
          <Button
            variant={pending?.decision === 'REJECT' ? 'danger' : 'primary'}
            pending={review.isPending}
            pendingLabel="Recording…"
            onClick={() => pending && review.mutate(pending, { onSuccess: () => setPending(null) })}
          >
            {pending?.decision === 'APPROVE' ? 'Approve verification' : 'Reject verification'}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
