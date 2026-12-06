import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSignedIn, openMenuIfCollapsed } from './menu';

async function signIn(page: Page, roleName: string) {
  await page.goto('/sign-in');
  await page.getByRole('radio', { name: new RegExp(roleName) }).check();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expectSignedIn(page);
}

const axe = (page: Page) =>
  new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();

test('the public status page shows each provider with text as well as colour, and is accessible', async ({
  page,
}) => {
  await page.goto('/system');
  await expect(page.getByRole('heading', { level: 1, name: 'System status' })).toBeVisible();

  const row = page.getByRole('row', { name: /AML sanctions screening/ });
  await expect(row).toContainText('Down');
  await expect(row).toContainText('Open: calls blocked');
  await expect(page.getByRole('row', { name: /BVN/ })).toContainText('Closed: accepting calls');
  await expect(page.getByText('Some providers are unavailable')).toBeVisible();
  await expect(page.getByRole('note')).toContainText('Simulated verification providers');

  expect((await axe(page)).violations).toEqual([]);
});

test('raw provider error text is shown to staff only', async ({ page }) => {
  await page.goto('/system');
  await expect(page.getByRole('row', { name: /AML sanctions/ })).toBeVisible();
  expect(await page.content()).not.toContain('ECONNRESET');
  await expect(page.getByText('Operator detail')).toHaveCount(0);

  await signIn(page, 'Operations');
  await page.goto('/system');
  await page.getByText('Operator detail').click();
  await expect(page.getByText(/ECONNRESET/)).toBeVisible();
});

test('when the service cannot be reached the page says so, offers a retry, and keeps working', async ({
  page,
}) => {
  await page.route('**/api/bff/health', (route) => route.abort());
  await page.goto('/system');
  const alert = page.locator('[role=alert]', { hasText: 'Status is unavailable' });
  await expect(alert).toBeVisible({ timeout: 15_000 });
  await expect(alert).toContainText('offline');
  await expect(alert.getByRole('button', { name: 'Try again' })).toBeVisible();
  expect((await axe(page)).violations).toEqual([]);

  await page.unroute('**/api/bff/health');
  await alert.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('row', { name: /BVN/ })).toBeVisible();
});

test('the signed-in home shows navigation for the role and does not scroll sideways', async ({
  page,
}) => {
  await signIn(page, 'Compliance');
  // The fake backend serves no queue counts, so the work list falls back to its neutral heading
  // and says each count is unavailable instead of showing a wrong number.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('waiting');
  await expect(page.getByRole('link', { name: /Possible sanctions matches/ })).toContainText(
    'Couldn’t count these',
  );
  // The provider chain says in words which provider is paused.
  await expect(page.getByRole('region', { name: 'Verification providers' })).toContainText(
    /AML screening\s*Paused/,
  );
  // On a narrow screen the navigation sits behind a Menu button.
  await openMenuIfCollapsed(page);
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'System' }),
  ).toBeVisible();

  expect((await axe(page)).violations).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
