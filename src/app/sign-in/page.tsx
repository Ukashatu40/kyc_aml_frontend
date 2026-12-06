import type { Metadata } from 'next';
import { env } from '@/lib/env';
import { safeReturnPath } from '@/lib/auth/route-policy';
import { SignInForm } from './sign-in-form';
import { SignInUnavailable } from './sign-in-unavailable';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  // Without DEMO_MODE this deployment has no sign-in of its own (a real identity provider owns it).
  // Say so plainly: a 404 here would make every page of the console look missing.
  if (!env().DEMO_MODE) return <SignInUnavailable />;
  const { returnTo } = await searchParams;

  return (
    <>
      <div
        role="note"
        className="border-b border-attention bg-surface px-4 py-2 text-center text-sm"
      >
        <strong className="font-semibold">Demo sign-in.</strong> You pick a role; nobody is
        authenticated. Vendors may be simulated.
      </div>
      <main id="main" className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-2xl font-semibold">Compliance Console</h1>
        <p className="mt-2 text-ink-muted">
          Choose a role to explore the console with the permissions that role has.
        </p>
        <SignInForm returnTo={safeReturnPath(returnTo) ?? undefined} />
      </main>
    </>
  );
}
