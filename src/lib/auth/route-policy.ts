import type { Role } from './roles';

const STAFF: Role[] = ['compliance_officer', 'ops_admin'];

/**
 * Which roles may open which pages. Longest matching prefix wins. This only decides what the UI
 * shows; the backend re-checks every call and is the authority.
 */
const RULES: Array<{ prefix: string; roles: Role[] }> = [
  { prefix: '/queues', roles: ['compliance_officer'] },
  { prefix: '/erasure', roles: ['compliance_officer'] },
  { prefix: '/customers', roles: STAFF },
  { prefix: '/requests/new', roles: ['ops_admin'] },
  { prefix: '/requests', roles: STAFF },
  { prefix: '/audit', roles: STAFF },
  { prefix: '/reports', roles: STAFF },
  { prefix: '/me', roles: ['customer'] },
];

/** Pages open without a session. */
export const PUBLIC_PATHS = ['/sign-in', '/system', '/forbidden'];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function canOpen(role: Role, pathname: string): boolean {
  const rule = RULES.filter(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  ).sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return rule ? rule.roles.includes(role) : true;
}

export function homeFor(role: Role): string {
  return role === 'customer' ? '/me' : '/';
}

/** A post-sign-in destination is honoured only if it is a same-origin relative path. */
export function safeReturnPath(candidate: string | null | undefined): string | null {
  if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//')) return null;
  if (candidate.includes('\\') || /[\u0000-\u001f]/.test(candidate)) return null;
  return candidate;
}
