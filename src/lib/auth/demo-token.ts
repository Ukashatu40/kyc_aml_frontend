import 'server-only';
import { SignJWT } from 'jose';
import { env } from '@/lib/env';
import type { SessionData } from './session-policy';

const TOKEN_LIFETIME = '5m';

/**
 * DEMO ONLY. Signs a short-lived backend access token for a demo identity, using the secret the
 * backend verifies with. A real deployment replaces this single function with a token obtained from
 * the lending platform's identity provider; nothing else in the console changes.
 */
export async function backendTokenFor(session: SessionData): Promise<string> {
  const { DEMO_MODE, DEMO_JWT_SECRET } = env();
  if (!DEMO_MODE || !DEMO_JWT_SECRET) {
    throw new Error('Demo tokens are disabled: set DEMO_MODE=true to enable demo sign-in');
  }
  return new SignJWT({
    actorType: 'USER',
    roles: [session.role],
    ...(session.customerId ? { customerId: session.customerId } : {}),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.actorId)
    .setIssuedAt()
    .setExpirationTime(TOKEN_LIFETIME)
    .sign(new TextEncoder().encode(DEMO_JWT_SECRET));
}
