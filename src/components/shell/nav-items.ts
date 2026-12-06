import type { Role } from '@/lib/auth/roles';
import { canOpen } from '@/lib/auth/route-policy';

export interface NavItem {
  href: string;
  label: string;
}

/**
 * Only routes that exist are listed; each phase adds its own entries. Groups follow the plan:
 * Work (queues), Records, Evidence, System.
 */
const ITEMS: Array<NavItem & { group: 'Work' | 'Records' | 'Evidence' | 'System' }> = [
  { group: 'Work', href: '/queues/aml', label: 'AML' },
  { group: 'Work', href: '/queues/reviews', label: 'Reviews' },
  { group: 'Work', href: '/erasure', label: 'Erasure' },
  { group: 'Records', href: '/customers', label: 'Customers' },
  { group: 'Records', href: '/requests', label: 'Requests' },
  { group: 'Evidence', href: '/reports/rbi', label: 'Reports' },
  { group: 'System', href: '/system', label: 'System' },
];

export function navFor(role: Role | null): NavItem[] {
  // Staff start the day on what is waiting for them; a customer's home is their own verification.
  const home: NavItem =
    role === 'customer' ? { href: '/me', label: 'Home' } : { href: '/', label: 'Today' };
  const visible = ITEMS.filter((i) => role === null || canOpen(role, i.href));
  return role ? [home, ...visible] : visible;
}
