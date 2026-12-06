'use client';

import { zodResolver } from '@/lib/forms/resolver';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { CountedTextarea } from '@/components/forms/counted-textarea';
import { Field, inputClass } from '@/components/forms/field';
import { useCustomer, useEscalateTier } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { TIER_LABEL, type KycTier } from '@/lib/format/labels';
import { higherTiers } from '@/lib/format/tiers';

const MIN_REASON = 10;
const schema = z.object({
  targetTier: z.string().min(1, 'Choose the tier to move to.'),
  reason: z.string().trim().min(MIN_REASON, `Write at least ${MIN_REASON} characters.`),
});
type FormValues = z.infer<typeof schema>;

export function EscalateTier({
  requestId,
  customerId,
  currentTier,
}: {
  requestId: string;
  customerId: string;
  currentTier: KycTier;
}) {
  const [open, setOpen] = useState(false);
  const customer = useCustomer(customerId);
  const escalate = useEscalateTier(requestId, customerId);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { reason: '' },
  });
  const { errors } = form.formState;
  const reason = useWatch({ control: form.control, name: 'reason' }) ?? '';
  const serverError = escalate.error ? asAppError(escalate.error) : null;

  const options = customer.data ? higherTiers(currentTier, customer.data.jurisdiction) : [];
  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      escalate.reset();
      form.reset({ reason: '' });
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => setOpen(true)}
        disabled={!customer.data || options.length === 0}
      >
        Escalate tier
      </Button>
      {customer.data && options.length === 0 ? (
        <p className="mt-1 text-sm text-ink-muted">Already at the highest tier.</p>
      ) : null}

      <Dialog
        open={open}
        onOpenChange={close}
        title="Escalate to a higher tier"
        description="Raises the customer’s tier and records your reason in the audit trail. It doesn’t re-run verification: start a new verification to collect what the higher tier needs."
      >
        {escalate.isSuccess ? (
          <div role="status">
            <p>
              Escalated from {TIER_LABEL[escalate.data.previousTier]} to{' '}
              {TIER_LABEL[escalate.data.newTier]}.
            </p>
            <div className="mt-5 flex justify-end">
              <Button onClick={() => close(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <form
            noValidate
            className="space-y-4"
            onSubmit={form.handleSubmit((v) =>
              escalate.mutate({ targetTier: v.targetTier as KycTier, reason: v.reason }),
            )}
          >
            <Field
              label="Move to"
              error={errors.targetTier?.message ?? serverError?.fieldErrors.targetTier}
            >
              {(p) => (
                <select {...p} {...form.register('targetTier')} className={inputClass}>
                  <option value="">Choose a tier</option>
                  {options.map((t) => (
                    <option key={t} value={t}>
                      {TIER_LABEL[t]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Reason" error={errors.reason?.message ?? serverError?.fieldErrors.reason}>
              {(p) => (
                <CountedTextarea
                  {...p}
                  {...form.register('reason')}
                  length={reason.trim().length}
                  min={MIN_REASON}
                  countId="esc-count"
                  rows={3}
                />
              )}
            </Field>
            {serverError ? (
              <ErrorState error={serverError} title="The escalation didn’t go through" />
            ) : null}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" type="button" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button type="submit" pending={escalate.isPending} pendingLabel="Escalating…">
                Escalate
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
