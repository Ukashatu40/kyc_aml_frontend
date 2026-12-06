import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { seedCustomers, signIn } from './helpers';

const BASE = 'http://localhost:3101';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

const VARIANTS = [
  { name: 'desktop light', viewport: { width: 1280, height: 900 }, colorScheme: 'light' as const },
  { name: 'mobile light', viewport: { width: 390, height: 844 }, colorScheme: 'light' as const },
  { name: 'desktop dark', viewport: { width: 1280, height: 900 }, colorScheme: 'dark' as const },
  { name: 'mobile dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark' as const },
];

const csrf = { 'x-requested-with': 'kyc-console', origin: BASE };

async function open(browser: Browser, v: (typeof VARIANTS)[number]): Promise<Page> {
  const context = await browser.newContext({
    baseURL: BASE,
    viewport: v.viewport,
    colorScheme: v.colorScheme,
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { __csp: string[] }).__csp.push(
        `${e.violatedDirective} ${e.blockedURI}`,
      ),
    );
  });
  return page;
}

/** Visits a route and asserts it is accessible, fits the screen and violates no CSP rule. */
async function check(page: Page, path: string, label: string, ready: () => Promise<void>) {
  await page.goto(path);
  await ready();
  await page.waitForLoadState('networkidle');
  const axe = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(
    axe.violations.map((v) => `${label}: ${v.id} (${v.nodes.length})`),
    label,
  ).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, `${label} scrolls sideways`).toBeLessThanOrEqual(0);
  const csp = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
  expect(csp, `${label} CSP violations`).toEqual([]);
}

test('every route is accessible, fits the screen and respects the CSP, in light and dark, desktop and mobile', async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const data = seedCustomers().nigeria;

  // Set up data once through the BFF, as operations.
  const setup = await open(browser, VARIANTS[0]!);
  await signIn(setup, /Operations/);
  const started = await setup.request.post('/api/bff/kyc/initiate', {
    data: { customerId: data.customerId },
    headers: csrf,
  });
  expect(started.status()).toBe(201);
  const requestId = ((await started.json()) as { requestId: string }).requestId;
  await setup.context().close();

  for (const v of VARIANTS) {
    const heading = (page: Page) => async () => {
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    };

    const officer = await open(browser, v);
    await signIn(officer, /Compliance/);
    const staffRoutes: Array<[string, string]> = [
      ['/', 'home'],
      ['/customers', 'customers'],
      [`/customers/${data.customerId}`, 'customer detail'],
      ['/requests', 'requests'],
      [`/requests/${requestId}`, 'request detail'],
      ['/queues/aml', 'aml queue'],
      ['/queues/reviews', 'review queue'],
      ['/erasure', 'erasure'],
      ['/reports/rbi', 'report'],
      [`/audit/${data.customerId}`, 'audit'],
      ['/system', 'system'],
      ['/forbidden', 'forbidden'],
      ['/no-such-page', 'not found'],
    ];
    for (const [path, name] of staffRoutes) {
      await check(officer, path, `${v.name} / officer / ${name}`, heading(officer));
    }
    // Open the data-heavy interactive states too: a dialog and a revealed payload.
    await officer.goto(`/audit/${data.customerId}`);
    await officer.getByRole('button', { name: 'Show details' }).first().click();
    await officer.getByRole('button', { name: 'Check the chain' }).click();
    await expect(officer.getByText('No break detected in the covered fields')).toBeVisible();
    expect(
      (await new AxeBuilder({ page: officer }).withTags(WCAG).analyze()).violations.map(
        (x) => x.id,
      ),
    ).toEqual([]);
    await officer.context().close();

    const ops = await open(browser, v);
    await signIn(ops, /Operations/);
    await check(
      ops,
      `/requests/new?customerId=${data.customerId}`,
      `${v.name} / ops / start verification`,
      heading(ops),
    );
    await ops.context().close();

    const customer = await open(browser, v);
    await customer.goto('/sign-in');
    await customer.getByRole('radio', { name: /^Customer/ }).check();
    await customer.getByLabel(/Customer ID/).fill(data.customerId);
    await customer.getByRole('button', { name: 'Sign in' }).click();
    await expect(
      customer.getByRole('heading', { level: 1, name: 'Your verification' }),
    ).toBeVisible();
    await check(customer, '/me', `${v.name} / customer / portal`, heading(customer));
    await customer.context().close();

    const anon = await open(browser, v);
    await check(anon, '/sign-in', `${v.name} / sign-in`, heading(anon));
    await anon.context().close();
  }
});
