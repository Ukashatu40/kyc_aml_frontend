import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Mark } from '@/components/shell/mark';
import { ThemeSwitch } from '@/components/shell/theme-switch';
import { env } from '@/lib/env';
import { safeReturnPath } from '@/lib/auth/route-policy';
import { THEME_COOKIE, parseTheme } from '@/lib/theme';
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
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <>
      <header className="border-b border-border bg-surface">
        <div
          role="note"
          className="border-b border-border bg-canvas px-4 py-2 text-center text-sm text-ink-muted"
        >
          <strong className="font-semibold text-ink">Demo sign-in.</strong> You pick a role; nobody
          is authenticated. Vendors may be simulated.
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2">
          <span className="flex min-h-11 items-center gap-2.5 text-[1.0625rem] font-semibold">
            <Mark className="h-5 w-7 text-primary" />
            Compliance Console
          </span>
          <ThemeSwitch initial={theme} />
        </div>
      </header>
      <main
        id="main"
        className="mx-auto grid max-w-7xl gap-x-6 gap-y-10 px-4 py-12 lg:grid-cols-12 lg:py-20"
      >
        <div className="lg:col-span-5">
          <h1 className="text-display font-semibold text-balance">Sign in to the console</h1>
          <p className="mt-4 max-w-prose text-lg text-ink-muted">
            Work the AML queue, decide held verifications and inspect the audit trail, where every
            decision is sealed into a hash chain. Choose a role to see the console with that role’s
            permissions.
          </p>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <SignInForm returnTo={safeReturnPath(returnTo) ?? undefined} />
        </div>
      </main>
    </>
  );
}
