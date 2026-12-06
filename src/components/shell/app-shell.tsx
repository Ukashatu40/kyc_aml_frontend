import type { ReactNode } from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { signOut } from '@/lib/auth/actions';
import { ROLE_LABELS } from '@/lib/auth/roles';
import type { SessionData } from '@/lib/auth/session-policy';
import { Providers } from '@/lib/api/providers';
import { readVendorMode } from '@/lib/server/vendor-mode';
import { THEME_COOKIE, parseTheme } from '@/lib/theme';
import { HeaderNav } from './header-nav';
import { Mark } from './mark';
import { navFor } from './nav-items';
import { ThemeSwitch } from './theme-switch';
import { VendorModeBanner } from './vendor-mode-banner';

/** Page chrome. `session` is null on the few public pages (system status), which still show the shell. */
export async function AppShell({
  session,
  children,
}: {
  session: SessionData | null;
  children: ReactNode;
}) {
  const items = navFor(session?.role ?? null);
  const [vendorMode, cookieStore] = await Promise.all([readVendorMode(), cookies()]);
  const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);
  return (
    <Providers>
      <header className="border-b border-border bg-surface">
        <VendorModeBanner initialMode={vendorMode} />
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:py-0">
          <Link
            href={session ? (session.role === 'customer' ? '/me' : '/') : '/sign-in'}
            className="flex min-h-11 items-center gap-2.5 text-[1.0625rem] font-semibold"
          >
            <Mark className="h-5 w-7 text-primary" />
            Compliance Console
          </Link>
          <HeaderNav items={items}>
            <div className="flex flex-wrap items-center gap-3 text-sm lg:flex-nowrap">
              <ThemeSwitch initial={theme} />
              {session ? (
                <>
                  <span className="max-w-48 truncate text-ink-muted lg:hidden xl:inline">
                    {session.displayName}
                    <span className="sr-only">, role: {ROLE_LABELS[session.role].name}</span>
                  </span>
                  <form action={signOut}>
                    <button
                      type="submit"
                      className="min-h-11 rounded-control border border-border bg-surface px-3.5 font-medium lg:min-h-9"
                    >
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <Link
                  href="/sign-in"
                  className="py-2 font-medium text-primary underline underline-offset-4"
                >
                  Sign in
                </Link>
              )}
            </div>
          </HeaderNav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-10">
        {children}
      </main>
    </Providers>
  );
}
