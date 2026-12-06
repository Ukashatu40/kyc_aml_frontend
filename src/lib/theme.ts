/**
 * The person's colour theme. "system" follows the operating system; "light" and "dark" pin it.
 * It lives in a plain cookie (not storage) so the server renders the right theme on the first
 * byte and the page never flashes. It is a display preference only and holds nothing personal.
 */
export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = 'kyc_theme';

export function parseTheme(value: string | undefined | null): Theme {
  return value === 'light' || value === 'dark' ? value : 'system';
}
