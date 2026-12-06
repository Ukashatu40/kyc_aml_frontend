import type { Metadata } from 'next';
import Link from 'next/link';
import { getSession } from '@/lib/auth/session';
import { homeFor } from '@/lib/auth/route-policy';

export const metadata: Metadata = { title: 'Not permitted' };

export default async function ForbiddenPage() {
  const session = await getSession();
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-title font-semibold">You don’t have access to this page</h1>
      <p className="mt-3 text-ink-muted">
        Your role can’t open it. If you need it, ask an administrator to change your role.
      </p>
      <p className="mt-6">
        <Link
          className="underline underline-offset-4"
          href={session ? homeFor(session.role) : '/sign-in'}
        >
          {session ? 'Go to your home page' : 'Sign in'}
        </Link>
      </p>
    </main>
  );
}
