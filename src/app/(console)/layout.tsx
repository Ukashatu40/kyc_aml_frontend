import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/shell/app-shell';
import { getSession } from '@/lib/auth/session';

/**
 * Every page in this group needs a signed-in user. Which role may open which path is enforced by
 * the proxy and re-checked by each page (requireAccess), since a layout cannot see the path.
 */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/sign-in');
  return <AppShell session={session}>{children}</AppShell>;
}
