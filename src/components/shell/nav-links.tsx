'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import type { NavItem } from './nav-items';

/**
 * The current page is marked by a custody-blue rule under its name (beside it in the narrow
 * menu), never by a filled pill, so colour stays reserved for state.
 */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col lg:flex-row lg:flex-wrap lg:gap-x-1">
      {items.map((item) => {
        const current = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? 'page' : undefined}
              className={clsx(
                'flex min-h-11 items-center px-3 text-[0.9375rem] lg:h-16 lg:min-h-0 lg:px-2.5',
                current
                  ? 'font-medium text-ink shadow-[inset_3px_0_0_var(--primary)] lg:shadow-[inset_0_-2px_0_var(--primary)]'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
