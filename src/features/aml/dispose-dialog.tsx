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
import { MIN_JUSTIFICATION } from '@/features/requests/manual-review-panel';
import { useDisposeMatch } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import type { components } from '@/lib/api/schema';

type Match = components['schemas']['AmlMatchDto'];

const schema = z.object({
  disposition: z.enum(['CLEARED', 'ESCALATED'], {
    message: 'Choose how to dispose of this match.',
  }),
  justification: z
    .string()
    .trim()
    .min(MIN_JUSTIFICATION, `Write at least ${MIN_JUSTIFICATION} characters.`),
});
type FormValues = z.infer<typeof schema>;

const CHOICES = {
  CLEARED: {
    label: 'Clear: not the same person',
    consequence: 'The match is closed as a false positive.',
  },
  ESCALATED: {
    label: 'Escalate: treat as a true match',
    consequence: 'The match is escalated for action against the account.',
  },
} as const;

export function DisposeDialog({ match, onClose }: { match: Match | null; onClose: () => void }) {
  const dispose = useDisposeMatch();
  const [confirming, setConfirming] = useState<FormValues | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { justification: '' },
  });
  const justification = useWatch({ control: form.control, name: 'justification' }) ?? '';
  const { errors } = form.formState;
  const serverError = dispose.error ? asAppError(dispose.error) : null;

  const close = () => {
    setConfirming(null);
    dispose.reset();
    form.reset({ justification: '' });
    onClose();
  };

  return (
    <Dialog
      open={match !== null}
      onOpenChange={(open) => !open && close()}
      title={confirming ? 'Record this decision?' : 'Review sanctions match'}
      description={
        confirming
          ? 'This can’t be undone.'
          : 'Your decision and justification go into the audit trail.'
      }
    >
      {match && dispose.isSuccess ? (
        <div role="status">
          <p>Recorded: {dispose.data.disposition === 'CLEARED' ? 'cleared' : 'escalated'}.</p>
          <div className="mt-5 flex justify-end">
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      ) : match && confirming ? (
        <div>
          <p className="text-sm">{CHOICES[confirming.disposition].consequence}</p>
          <blockquote className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap border-l-2 border-border pl-3 text-sm text-ink-muted">
            {confirming.justification}
          </blockquote>
          {serverError ? (
            <div className="mt-4">
              <ErrorState error={serverError} title="The decision wasn’t recorded" />
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={() => setConfirming(null)}>
              Go back
            </Button>
            <Button
              variant={confirming.disposition === 'ESCALATED' ? 'danger' : 'primary'}
              pending={dispose.isPending}
              pendingLabel="Recording…"
              onClick={() => dispose.mutate({ matchId: match.matchId, body: confirming })}
            >
              {confirming.disposition === 'CLEARED' ? 'Clear match' : 'Escalate match'}
            </Button>
          </div>
        </div>
      ) : match ? (
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.handleSubmit((v) => setConfirming(v))}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-ink-muted">Matched name</dt>
            <dd>{match.matchedName}</dd>
            <dt className="text-ink-muted">List</dt>
            <dd>{match.matchedList}</dd>
            <dt className="text-ink-muted">Confidence</dt>
            <dd className="font-mono">{match.matchConfidence}%</dd>
          </dl>
          <fieldset>
            <legend className="text-sm font-medium">Decision</legend>
            <div className="mt-2 space-y-2">
              {(['CLEARED', 'ESCALATED'] as const).map((d) => (
                <label key={d} className="flex items-center gap-3">
                  <input
                    type="radio"
                    value={d}
                    className="size-4 accent-primary"
                    {...form.register('disposition')}
                  />
                  <span>{CHOICES[d].label}</span>
                </label>
              ))}
            </div>
            {errors.disposition ? (
              <p className="mt-1 text-sm text-danger">{errors.disposition.message}</p>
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
                countId="dispose-count"
              />
            )}
          </Field>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={close}>
              Cancel
            </Button>
            <Button type="submit">Review decision</Button>
          </div>
        </form>
      ) : null}
    </Dialog>
  );
}
