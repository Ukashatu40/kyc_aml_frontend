'use client';

import { zodResolver } from '@/lib/forms/resolver';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Field, inputClass } from '@/components/forms/field';
import { useCustomer, useInitiateKyc } from '@/lib/api/hooks';
import { asAppError } from '@/lib/api/errors';
import { JURISDICTION_LABEL } from '@/lib/format/labels';
import { Skeleton } from '@/components/ui/skeleton';

const schema = z.object({
  loanAmountInr: z.coerce
    .number()
    .min(0, 'Enter zero or more.')
    .max(1_000_000_000, 'That amount is too large.'),
  isPep: z.boolean(),
  isHighRiskJurisdiction: z.boolean(),
});
type FormValues = z.input<typeof schema>;

export function InitiateForm({ customerId }: { customerId: string }) {
  const router = useRouter();
  const customer = useCustomer(customerId);
  const initiate = useInitiateKyc();
  const form = useForm<FormValues, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { loanAmountInr: 0, isPep: false, isHighRiskJurisdiction: false },
  });
  const { errors } = form.formState;
  const serverError = initiate.error ? asAppError(initiate.error) : null;

  if (customer.isPending) return <Skeleton className="h-40 max-w-md" />;
  if (customer.error || !customer.data) {
    return (
      <ErrorState
        error={customer.error}
        onRetry={() => void customer.refetch()}
        title="This customer couldn’t be loaded"
      />
    );
  }
  const isIndia = customer.data.jurisdiction === 'INDIA';

  const onSubmit = form.handleSubmit((values) => {
    initiate.mutate(
      {
        customerId,
        isPep: values.isPep,
        // Nigerian tiers come from the BVN/NIN on file; the loan amount and jurisdiction-risk flag apply to India only.
        ...(isIndia
          ? {
              loanAmountInr: values.loanAmountInr,
              isHighRiskJurisdiction: values.isHighRiskJurisdiction,
            }
          : {}),
      } as Parameters<typeof initiate.mutate>[0],
      { onSuccess: (res) => router.push(`/requests/${res.requestId}`) },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-md space-y-5">
      <p className="text-sm text-ink-muted">
        {JURISDICTION_LABEL[customer.data.jurisdiction]} customer{' '}
        <span className="font-mono">{customer.data.externalId}</span>
      </p>
      {isIndia ? (
        <>
          <Field
            label="Loan amount (INR)"
            hint="Decides the verification tier."
            error={errors.loanAmountInr?.message ?? serverError?.fieldErrors.loanAmountInr}
          >
            {(p) => (
              <input
                {...p}
                {...form.register('loanAmountInr')}
                type="number"
                inputMode="numeric"
                min={0}
                className={inputClass}
              />
            )}
          </Field>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              {...form.register('isHighRiskJurisdiction')}
            />{' '}
            High-risk jurisdiction
          </label>
        </>
      ) : (
        <p className="max-w-prose text-sm text-ink-muted">
          The CBN tier is chosen from the BVN and NIN on file: one gives Tier 1, both give Tier 2,
          and a politically exposed person is always Tier 3.
        </p>
      )}
      <label className="flex items-center gap-3">
        <input type="checkbox" className="size-5 accent-primary" {...form.register('isPep')} />{' '}
        Politically exposed person
      </label>

      {serverError ? (
        <ErrorState error={serverError} title="Verification couldn’t be started" />
      ) : null}
      <Button type="submit" pending={initiate.isPending} pendingLabel="Starting…">
        Start verification
      </Button>
    </form>
  );
}
