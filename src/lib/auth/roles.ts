/** Roles the console serves. The backend also has a `system` role for integrations; it has no UI. */
export const ROLES = ['compliance_officer', 'ops_admin', 'customer'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, { name: string; summary: string }> = {
  compliance_officer: {
    name: 'Compliance officer',
    summary:
      'Decide AML matches and manual reviews, run erasure requests, inspect the audit trail.',
  },
  ops_admin: {
    name: 'Operations',
    summary: 'Look up customers, start verifications and follow them to completion.',
  },
  customer: {
    name: 'Customer',
    summary: 'See where your verification stands, upload documents and request erasure.',
  },
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}
