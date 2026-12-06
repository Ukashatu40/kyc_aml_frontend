import type { Role } from '@/lib/auth/roles';

type Method = 'GET' | 'POST';
type Access = Role[] | 'public';

interface Rule {
  method: Method;
  /** Matches the path after `/api/v1/`. */
  pattern: RegExp;
  access: Access;
  /** Mutations that send a body must be JSON. */
  demoOnly?: boolean;
}

const ID = '[0-9a-fA-F-]{36}';
const OPAQUE = '[A-Za-z0-9_.-]{1,100}';
const re = (s: string) => new RegExp(`^${s}$`);

const OFFICER: Role[] = ['compliance_officer'];
const STAFF: Role[] = ['compliance_officer', 'ops_admin'];
const OPS: Role[] = ['ops_admin'];

/**
 * The only upstream calls the browser may cause. Anything not listed is refused before a request
 * is made, so this proxy cannot be used to reach other backend routes (webhooks, metrics) or other
 * hosts. Roles mirror the backend's @Roles decorators as a second check; the backend stays the
 * authority. `system` is deliberately absent: it is an integration role with no console.
 */
export const ALLOWLIST: Rule[] = [
  { method: 'GET', pattern: re('health'), access: 'public' },
  { method: 'GET', pattern: re('health/vendors'), access: 'public' },

  { method: 'GET', pattern: re('customers'), access: STAFF },
  { method: 'GET', pattern: re(`customers/${ID}`), access: STAFF },

  { method: 'GET', pattern: re('kyc/requests'), access: [...STAFF, 'customer'] },
  { method: 'POST', pattern: re('kyc/initiate'), access: OPS },
  { method: 'GET', pattern: re(`kyc/${ID}/status`), access: [...STAFF, 'customer'] },
  { method: 'POST', pattern: re(`kyc/${ID}/documents`), access: [...OPS, 'customer'] },
  { method: 'GET', pattern: re(`kyc/customer/${ID}/history`), access: STAFF },
  { method: 'POST', pattern: re(`kyc/${ID}/escalate`), access: STAFF },
  { method: 'POST', pattern: re(`kyc/${ID}/manual-review`), access: OFFICER },
  { method: 'POST', pattern: re(`kyc/${ID}/retry`), access: STAFF },

  { method: 'GET', pattern: re(`risk/customer/${ID}/score`), access: STAFF },
  { method: 'POST', pattern: re(`risk/customer/${ID}/recalculate`), access: STAFF },

  { method: 'GET', pattern: re('aml/matches'), access: STAFF },
  { method: 'POST', pattern: re('aml/screen'), access: STAFF },
  { method: 'GET', pattern: re(`aml/screen/${OPAQUE}`), access: STAFF },
  { method: 'POST', pattern: re(`aml/${ID}/dispose`), access: OFFICER },
  { method: 'POST', pattern: re(`aml/monitor/${ID}`), access: STAFF },
  { method: 'POST', pattern: re('aml/batch-classify'), access: STAFF },

  { method: 'GET', pattern: re(`audit/customer/${ID}`), access: STAFF },
  { method: 'GET', pattern: re(`audit/chain-verify/${ID}`), access: STAFF },
  { method: 'POST', pattern: re('audit/report/rbi-inspection'), access: STAFF },
  { method: 'GET', pattern: re(`audit/request/${ID}/steps`), access: STAFF },

  { method: 'POST', pattern: re('data/erasure-request/submit'), access: [...OFFICER, 'customer'] },
  { method: 'POST', pattern: re('data/erasure-request'), access: OFFICER },
  { method: 'GET', pattern: re('data/erasure-requests'), access: [...OFFICER, 'customer'] },
  { method: 'GET', pattern: re(`data/erasure-request/${ID}`), access: [...OFFICER, 'customer'] },

  { method: 'GET', pattern: re('simulation/outages'), access: STAFF, demoOnly: true },
  { method: 'POST', pattern: re('simulation/outage'), access: OPS, demoOnly: true },
];

export type Match =
  { kind: 'allowed'; access: Access } | { kind: 'not-found' } | { kind: 'method-not-allowed' };

export function matchRoute(method: string, upstreamPath: string, demoMode: boolean): Match {
  const byPath = ALLOWLIST.filter((r) => r.pattern.test(upstreamPath) && (!r.demoOnly || demoMode));
  if (byPath.length === 0) return { kind: 'not-found' };
  const rule = byPath.find((r) => r.method === method);
  return rule ? { kind: 'allowed', access: rule.access } : { kind: 'method-not-allowed' };
}

export function roleMayCall(access: Access, role: Role | undefined): boolean {
  return access === 'public' || (role !== undefined && access.includes(role));
}
