import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { expectSignedIn, openMenuIfCollapsed } from './menu';

const CSRF = { 'x-requested-with': 'kyc-console' };

/** Picks a role and submits. Use `signedInAs` when the test needs the session to exist afterwards. */
async function signInAs(page: Page, roleName: string, customerId?: string) {
  await page.goto('/sign-in');
  await page.getByRole('radio', { name: new RegExp(roleName) }).check();
  if (customerId) await page.getByLabel(/Customer ID/).fill(customerId);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('the sign-in page is accessible, labelled as a demo, and sends a strict CSP', async ({
  page,
}) => {
  const response = await page.goto('/sign-in');
  expect(response?.headers()['content-security-policy']).toContain("object-src 'none'");
  await expect(page.getByRole('note')).toContainText('Demo sign-in');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

async function signedInAs(page: Page, roleName: string) {
  await signInAs(page, roleName);
  await expectSignedIn(page);
}

test('the skip link is the first focus stop and reaches the main landmark', async ({ page }) => {
  await page.goto('/sign-in');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await skip.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('protected pages send a signed-out visitor to sign in, and never to another site', async ({
  page,
}) => {
  await page.goto('/requests');
  await expect(page).toHaveURL(/\/sign-in\?returnTo=%2Frequests$/);

  await page.goto('/sign-in?returnTo=//evil.example');
  await signedInAs(page, 'Operations');
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test('a customer session needs a customer ID', async ({ page }) => {
  await signInAs(page, 'Customer');
  await expect(page.locator('#form-error')).toContainText('customer ID');
});

test('the access token never reaches browser JavaScript, and the BFF calls the backend as the signed-in role', async ({
  page,
}) => {
  await signedInAs(page, 'Operations');

  const cookies = await page.context().cookies();
  const session = cookies.find((c) => c.name === 'kyc_session');
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Lax');
  expect(await page.evaluate(() => document.cookie)).not.toContain('kyc_session');
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).toBe(
    '{}',
  );
  expect(await page.content()).not.toMatch(/eyJ[\w-]+\.[\w-]+\.[\w-]+/);

  const res = await page.request.get('/api/bff/kyc/requests');
  expect(res.status()).toBe(200);
  expect(res.headers()['cache-control']).toBe('no-store');
  expect((await res.json()).seen.roles).toEqual(['ops_admin']);
});

test('the BFF refuses unlisted routes, cross-origin mutations and signed-out callers', async ({
  page,
}) => {
  const signedOut = await page.request.get('/api/bff/kyc/requests');
  expect(signedOut.status()).toBe(401);

  await signedInAs(page, 'Operations');
  expect((await page.request.get('/api/bff/metrics')).status()).toBe(404);
  expect((await page.request.get('/api/bff/webhooks/v1/video-kyc/callback')).status()).toBe(404);

  const noHeader = await page.request.post('/api/bff/kyc/initiate', { data: {} });
  expect(noHeader.status()).toBe(403);
  const foreign = await page.request.post('/api/bff/kyc/initiate', {
    data: {},
    headers: { ...CSRF, origin: 'https://evil.example' },
  });
  expect(foreign.status()).toBe(403);
});

test('a role that may not open an area is sent to the not-permitted page, and sign-out ends the session', async ({
  page,
}) => {
  await signedInAs(page, 'Operations');
  await page.goto('/queues/aml');
  await expect(page).toHaveURL(/\/forbidden$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('don’t have access');

  await page.goto('/');
  await openMenuIfCollapsed(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await page.request.get('/api/bff/kyc/requests')).status()).toBe(401);
});

test('an action with no body, such as retry, passes through the BFF', async ({ page }) => {
  await signedInAs(page, 'Operations');
  const res = await page.request.post('/api/bff/kyc/3f2b8c1e-5a7d-4e9a-8d1c-0b6e4a2f9c11/retry', {
    headers: { 'x-requested-with': 'kyc-console', origin: new URL(page.url()).origin },
  });
  expect(res.status()).toBe(200);
});
