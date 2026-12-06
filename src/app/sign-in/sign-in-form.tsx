'use client';

import { useActionState } from 'react';
import { signInDemo, type SignInState } from '@/lib/auth/actions';
import { ROLES, ROLE_LABELS } from '@/lib/auth/roles';

export function SignInForm({ returnTo }: { returnTo?: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInDemo, {});

  return (
    <form
      action={action}
      noValidate
      className="space-y-6"
      aria-describedby={state.error ? 'form-error' : undefined}
    >
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}

      <fieldset className="space-y-3">
        <legend className="text-base font-medium">Sign in as</legend>
        {ROLES.map((r) => (
          <label
            key={r}
            className="flex cursor-pointer items-start gap-3 rounded-surface border border-border bg-surface p-4 hover:border-ink-muted has-[:checked]:border-primary has-[:checked]:ring-1 has-[:checked]:ring-primary"
          >
            <input
              type="radio"
              name="role"
              value={r}
              defaultChecked={r === 'compliance_officer'}
              className="mt-1 size-4 accent-primary"
            />
            <span>
              <span className="block font-medium">{ROLE_LABELS[r].name}</span>
              <span className="block text-sm text-ink-muted">{ROLE_LABELS[r].summary}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div>
        <label htmlFor="customerId" className="block text-sm font-medium">
          Customer ID (Customer role only)
        </label>
        <input
          id="customerId"
          name="customerId"
          aria-invalid={state.error ? true : undefined}
          autoComplete="off"
          spellCheck={false}
          aria-describedby="customerId-hint"
          className="mt-1 w-full rounded-control border border-border bg-surface px-3 py-2 font-mono text-sm"
        />
        <p id="customerId-hint" className="mt-1 text-sm text-ink-muted">
          Required only when signing in as a customer: that session can act for this one customer.
          Seeded demo customers are listed by{' '}
          <code className="font-mono">npm run demo -- seed</code> in the backend.
        </p>
      </div>

      {state.error ? (
        <p
          id="form-error"
          role="alert"
          className="rounded-control border border-danger p-3 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-control bg-primary px-5 py-2 font-medium text-on-primary disabled:opacity-60"
      >
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
