'use client';

import clsx from 'clsx';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { THEME_COOKIE, type Theme } from '@/lib/theme';

const OPTIONS: Array<{ value: Theme; label: string; icon: LucideIcon }> = [
  { value: 'system', label: 'Match system', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

const YEAR = 60 * 60 * 24 * 365;

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') {
    delete root.dataset.theme;
    document.cookie = `${THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  } else {
    root.dataset.theme = theme;
    document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=${YEAR}; SameSite=Lax`;
  }
}

/** Three pressed-state buttons; the server already rendered the chosen theme, so nothing flashes. */
export function ThemeSwitch({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);
  return (
    <div
      role="group"
      aria-label="Colour theme"
      className="inline-flex shrink-0 rounded-control border border-border p-0.5"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          aria-label={label}
          title={label}
          onClick={() => {
            apply(value);
            setTheme(value);
          }}
          className={clsx(
            'inline-grid size-10 place-items-center rounded-[6px] lg:size-8',
            theme === value ? 'bg-primary text-on-primary' : 'text-ink-muted hover:text-ink',
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      ))}
    </div>
  );
}
