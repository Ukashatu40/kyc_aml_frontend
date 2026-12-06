import type { ReactNode } from 'react';
import Link from 'next/link';
import { signOut } from '@/lib/auth/actions';
import { ROLE_LABELS } from '@/lib/auth/roles';
import type { SessionData } from '@/lib/auth/session-policy';
import { Providers } from '@/lib/api/providers';
import { HeaderNav } from './header-nav';
import { navFor } from './nav-items';
import { VendorModeBanner } from './vendor-mode-banner';

/** Page chrome. `session` is null on the few public pages (system status), which still show the shell. */
export function AppShell({
  session,
  children,
}: {
  session: SessionData | null;
  children: ReactNode;
}) {
  const items = navFor(session?.role ?? null);
  return (
    <Providers>
      <VendorModeBanner />
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
          <Link href={session ? '/' : '/sign-in'} className="py-2 text-base font-semibold">
            Compliance Console
          </Link>
          <HeaderNav items={items}>
            {session ? (
              <div className="flex items-center gap-3 text-sm">
                <span>
                  {session.displayName}
                  <span className="sr-only">, role: {ROLE_LABELS[session.role].name}</span>
                </span>
                <form action={signOut}>
                  <button
                    type="submit"
                    className="min-h-11 rounded-control border border-border px-3 py-1.5 font-medium md:min-h-9"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <Link
                href="/sign-in"
                className="py-2 text-sm font-medium underline underline-offset-4"
              >
                Sign in
              </Link>
            )}
          </HeaderNav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        {children}
      </main>
    </Providers>
  );
}
