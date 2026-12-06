import { expect, type Page } from '@playwright/test';

/** On a narrow screen the navigation and Sign out sit behind a Menu button, as they do for a person. */
export async function openMenuIfCollapsed(page: Page) {
  const menu = page.getByRole('button', { name: 'Menu' });
  // The header streams in behind a loading skeleton, so wait for it before deciding whether the
  // navigation is collapsed (Menu button) or already laid out (Sign out button).
  await expect(menu.or(page.getByRole('button', { name: 'Sign out' }))).toBeVisible();
  if (!(await menu.isVisible())) return;
  // The button only responds once the page has hydrated; wait for that, then click once.
  await expect(menu).toHaveAttribute('data-hydrated', 'true');
  if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
}

/** Signed in means the sign-in redirect has finished and a page has rendered, whatever the screen size. */
export async function expectSignedIn(page: Page) {
  await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'));
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}
