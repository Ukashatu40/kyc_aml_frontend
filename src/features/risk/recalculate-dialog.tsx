'use client';

import { zodResolver } from '@/lib/forms/resolver';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { Field, inputClass } from '@/components/forms/field';
import { useRecalculateRisk } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { TIER_LABEL, type KycTier } from '@/lib/format/labels';
import { FACTOR_KEYS, FACTOR_LABEL } from './factors';

const score = z.coerce.number().min(0, 'Enter 0 to 100.').max(100, 'Enter 0 to 100.');
const fullSchema = z.object({
  productType: score,
  transactionAnomaly: score,
  jurisdictionalRisk: score,
  pepStatus: score,
  amlResults: score,
});
const deltaSchema = z.object({
  deltas: z
    .array(
      z.object({
        reason: z.string().trim().min(10, 'Write at least 10 characters.'),
        points: z.coerce.number().int('Enter a whole number.'),
      }),
    )
    .min(1, 'Add at least one change.'),
});

type Mode = 'FULL_RECALCULATION' | 'DELTA_APPLICATION';

export function RecalculateRisk({ customerId }: { customerId: string }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('FULL_RECALCULATION');
  const mutation = useRecalculateRisk(customerId);
  const serverError = mutation.error ? asAppError(mutation.error) : null;

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) mutation.reset();
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Recalculate risk
      </Button>
      <Dialog
        open={open}
        onOpenChange={close}
        title="Recalculate risk score"
        description="A score above 60 raises the customer to the enhanced-due-diligence tier automatically."
      >
        {mutation.isSuccess ? (
          <div role="status" className="space-y-2">
            <p>
              Score changed from{' '}
              <strong className="font-mono">{mutation.data.previousScore}</strong> to{' '}
              <strong className="font-mono">{mutation.data.newScore}</strong>.
            </p>
            {mutation.data.tierUpgraded ? (
              <p>
                The customer moved from{' '}
                {TIER_LABEL[mutation.data.previousTier as KycTier] ?? mutation.data.previousTier} to{' '}
                {TIER_LABEL[mutation.data.newTier as KycTier] ?? mutation.data.newTier}.
              </p>
            ) : null}
            <div className="flex justify-end pt-3">
              <Button onClick={() => close(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <fieldset>
              <legend className="text-sm font-medium">How to calculate</legend>
              <div className="mt-2 space-y-2">
                <label className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="mode"
                    className="mt-1 size-4 accent-primary"
                    checked={mode === 'FULL_RECALCULATION'}
                    onChange={() => setMode('FULL_RECALCULATION')}
                  />
                  <span>
                    Score the five factors afresh
                    <span className="block text-sm text-ink-muted">
                      Replaces the current breakdown.
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="mode"
                    className="mt-1 size-4 accent-primary"
                    checked={mode === 'DELTA_APPLICATION'}
                    onChange={() => setMode('DELTA_APPLICATION')}
                  />
                  <span>
                    Adjust the current score
                    <span className="block text-sm text-ink-muted">
                      Add or subtract points, each with a reason.
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>
            {mode === 'FULL_RECALCULATION' ? (
              <FullForm
                pending={mutation.isPending}
                fieldErrors={serverError?.fieldErrors ?? {}}
                onSubmit={(factors) => mutation.mutate({ kind: 'FULL_RECALCULATION', factors })}
              />
            ) : (
              <DeltaForm
                pending={mutation.isPending}
                onSubmit={(deltas) => mutation.mutate({ kind: 'DELTA_APPLICATION', deltas })}
              />
            )}
            {serverError ? (
              <ErrorState error={serverError} title="The recalculation didn’t go through" />
            ) : null}
          </div>
        )}
      </Dialog>
    </>
  );
}

function FullForm({
  pending,
  fieldErrors,
  onSubmit,
}: {
  pending: boolean;
  fieldErrors: Record<string, string>;
  onSubmit: (v: z.output<typeof fullSchema>) => void;
}) {
  const form = useForm<z.input<typeof fullSchema>, unknown, z.output<typeof fullSchema>>({
    resolver: zodResolver(fullSchema),
    defaultValues: Object.fromEntries(FACTOR_KEYS.map((k) => [k, 0])) as z.input<typeof fullSchema>,
  });
  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <p className="text-sm text-ink-muted">
        Score each factor from 0 (no concern) to 100 (highest concern).
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {FACTOR_KEYS.map((k) => (
          <Field
            key={k}
            label={FACTOR_LABEL[k]}
            error={form.formState.errors[k]?.message ?? fieldErrors[k]}
          >
            {(p) => (
              <input
                {...p}
                {...form.register(k)}
                type="number"
                min={0}
                max={100}
                inputMode="numeric"
                className={inputClass}
              />
            )}
          </Field>
        ))}
      </div>
      <div className="flex justify-end">
        <Button type="submit" pending={pending} pendingLabel="Calculating…">
          Recalculate
        </Button>
      </div>
    </form>
  );
}

function DeltaForm({
  pending,
  onSubmit,
}: {
  pending: boolean;
  onSubmit: (d: Array<{ reason: string; points: number }>) => void;
}) {
  const form = useForm<z.input<typeof deltaSchema>, unknown, z.output<typeof deltaSchema>>({
    resolver: zodResolver(deltaSchema),
    defaultValues: { deltas: [{ reason: '', points: 0 }] },
  });
  const rows = useFieldArray({ control: form.control, name: 'deltas' });
  const errors = form.formState.errors.deltas;
  return (
    <form noValidate onSubmit={form.handleSubmit((v) => onSubmit(v.deltas))} className="space-y-4">
      {rows.fields.map((row, i) => (
        <div key={row.id} className="grid gap-3 sm:grid-cols-[1fr_7rem_auto] sm:items-start">
          <Field label={`Reason ${i + 1}`} error={errors?.[i]?.reason?.message}>
            {(p) => (
              <input
                {...p}
                {...form.register(`deltas.${i}.reason`)}
                className={inputClass}
                autoComplete="off"
              />
            )}
          </Field>
          <Field label="Points" error={errors?.[i]?.points?.message}>
            {(p) => (
              <input
                {...p}
                {...form.register(`deltas.${i}.points`)}
                type="number"
                step={1}
                inputMode="numeric"
                className={inputClass}
              />
            )}
          </Field>
          {rows.fields.length > 1 ? (
            <Button
              type="button"
              variant="secondary"
              className="sm:mt-6"
              aria-label={`Remove change ${i + 1}`}
              onClick={() => rows.remove(i)}
            >
              Remove
            </Button>
          ) : null}
        </div>
      ))}
      {typeof errors?.message === 'string' ? (
        <p className="text-sm text-danger">{errors.message}</p>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        onClick={() => rows.append({ reason: '', points: 0 })}
      >
        Add another change
      </Button>
      <div className="flex justify-end">
        <Button type="submit" pending={pending} pendingLabel="Applying…">
          Apply changes
        </Button>
      </div>
    </form>
  );
}
