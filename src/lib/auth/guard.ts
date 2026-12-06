import 'server-only';
import { redirect } from 'next/navigation';
import { canOpen } from './route-policy';
import { getSession, type SessionData } from './session';

/**
 * Call at the top of every protected page. Re-checks the session on the server (the proxy only does
 * an optimistic cookie-presence check) and applies the role policy for `pathname`.
 */
export async function requireAccess(pathname: string): Promise<SessionData> {
  const session = await getSession();
  if (!session) redirect(`/sign-in?returnTo=${encodeURIComponent(pathname)}`);
  if (!canOpen(session.role, pathname)) redirect('/forbidden');
  return session;
}
