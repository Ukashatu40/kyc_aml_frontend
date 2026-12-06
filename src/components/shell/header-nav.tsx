'use client';

import clsx from 'clsx';
import { Menu, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { NavLinks } from './nav-links';
import type { NavItem } from './nav-items';

/**
 * Navigation and the user area. On wide screens they sit in the header row; below 1024 px they
 * fold behind a Menu button so the page content, not the chrome, gets the screen.
 */
const noSubscription = () => () => {};

export function HeaderNav({ items, children }: { items: NavItem[]; children: ReactNode }) {
  // The menu is open only on the path it was opened on, so navigating closes it without an effect.
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  // False while rendering on the server, true once the browser has taken over. Lets automated
  // checks (and anything else) tell when the button will actually respond.
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        data-hydrated={hydrated}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-3 py-2 text-sm font-medium lg:hidden"
      >
        {open ? (
          <X aria-hidden="true" className="size-4" />
        ) : (
          <Menu aria-hidden="true" className="size-4" />
        )}
        Menu
      </button>
      <div
        id="site-menu"
        className={clsx(
          'w-full flex-col gap-4 border-t border-border py-4 lg:flex lg:w-auto lg:min-w-0 lg:flex-1 lg:flex-row lg:items-center lg:gap-6 lg:border-0 lg:py-0',
          open ? 'flex' : 'hidden',
        )}
      >
        <nav aria-label="Main" className="min-w-0 lg:flex-1">
          <NavLinks items={items} />
        </nav>
        {children}
      </div>
    </>
  );
}
