import { isRole, type Role } from './roles';

export const SESSION_COOKIE = 'kyc_session';
export const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
export const ABSOLUTE_TIMEOUT_MS = 8 * 60 * 60 * 1000;

/**
 * What the session holds: who signed in, never a token. The backend access token is minted
 * per upstream call (see demo-token.ts), so no long-lived bearer exists at rest.
 */
export interface SessionData {
  role: Role;
  /** JWT `sub` presented to the backend; appears in the audit trail as the actor. */
  actorId: string;
  displayName: string;
  /** Customer-role sessions only: the one customer this session may act for. */
  customerId?: string;
  signedInAt: number;
  lastActiveAt: number;
}

export function isLive(s: Partial<SessionData>, now = Date.now()): s is SessionData {
  return (
    isRole(s.role) &&
    typeof s.actorId === 'string' &&
    typeof s.signedInAt === 'number' &&
    typeof s.lastActiveAt === 'number' &&
    now - s.signedInAt < ABSOLUTE_TIMEOUT_MS &&
    now - s.lastActiveAt < IDLE_TIMEOUT_MS
  );
}
