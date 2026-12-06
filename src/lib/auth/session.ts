import 'server-only';
import { cookies } from 'next/headers';
import { getIronSession, type SessionOptions } from 'iron-session';
import { env } from '@/lib/env';
import type { Role } from './roles';
import { ABSOLUTE_TIMEOUT_MS, SESSION_COOKIE, isLive, type SessionData } from './session-policy';

export { ABSOLUTE_TIMEOUT_MS, IDLE_TIMEOUT_MS, SESSION_COOKIE, isLive } from './session-policy';
export type { SessionData } from './session-policy';

export function sessionOptions(): SessionOptions {
  return {
    cookieName: SESSION_COOKIE,
    password: env().SESSION_SECRET,
    ttl: ABSOLUTE_TIMEOUT_MS / 1000,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  };
}

export async function openSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

/** What client components may know about the signed-in user. */
export interface PublicSession {
  role: Role;
  displayName: string;
}

/** The current session if it is signed in and unexpired; null otherwise. Read-only (safe in RSC). */
export async function getSession(): Promise<SessionData | null> {
  const session = await openSession();
  return isLive(session) ? session : null;
}
