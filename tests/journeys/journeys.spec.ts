import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { TINY_PNG, openCustomer, seedCustomers, setOutage, signIn } from './helpers';

const customers = seedCustomers();
const OPS = /Operations/;

test.describe.configure({ mode: 'serial' });

test('India: find the customer, start verification, upload the Aadhaar, and reach Verified', async ({
  page,
}) => {
  await signIn(page, OPS);
  await openCustomer(page, customers.india.externalId);

  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByLabel(/Loan amount/).fill('30000');
  await page.getByRole('button', { name: 'Start verification' }).click();

  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);
  await expect(page.getByText('Waiting for documents').first()).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Aadhaar' })).toContainText('Needed');

  await page
    .getByLabel('File')
    .setInputFiles({ name: 'aadhaar.png', mimeType: 'image/png', buffer: TINY_PNG });
  await page.getByRole('button', { name: 'Upload document' }).click();

  await expect(page.getByText('Verified').first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole('list', { name: 'Progress' })).toContainText('Decision');
  await expect(page.getByRole('table', { name: 'Verification steps' })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test('Nigeria: BVN and NIN on file give Tier 2 and are verified straight away, with no documents to upload', async ({
  page,
}) => {
  await signIn(page, OPS);
  await openCustomer(page, customers.nigeria.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByRole('button', { name: 'Start verification' }).click();

  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);
  await expect(page.getByText('CBN Tier 2')).toBeVisible();
  await expect(page.getByText('Verified').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Documents' })).toHaveCount(0);
});

test('a sanctions match is held for an officer instead of being verified', async ({ page }) => {
  await signIn(page, OPS);
  await openCustomer(page, customers.sanctioned.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByRole('button', { name: 'Start verification' }).click();

  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);
  await expect(page.getByText('Needs officer review').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Waiting for an officer')).toBeVisible();
});

test('a provider outage leaves the request waiting, not rejected, and a retry after recovery verifies it', async ({
  page,
}) => {
  // A fresh Nigerian customer, so this journey does not depend on the earlier ones.
  const fresh = seedCustomers().nigeria;
  await signIn(page, OPS);
  await setOutage(page, 'bvn', true);
  try {
    await openCustomer(page, fresh.externalId);
    await page.getByRole('link', { name: 'Start verification' }).click();
    await page.getByRole('button', { name: 'Start verification' }).click();

    // The adapter retries with backoff before giving up, so starting takes a while.
    await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/, { timeout: 60_000 });
    await expect(page.getByRole('heading', { name: 'A provider was unavailable' })).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByText(/not been rejected/).first()).toBeVisible();
    await expect(page.getByText('Rejected', { exact: true })).toHaveCount(0);
  } finally {
    await setOutage(page, 'bvn', false);
  }

  await page.getByRole('button', { name: 'Retry verification' }).click();
  await expect(page.getByText('Verified').first()).toBeVisible({ timeout: 60_000 });
});

const OFFICER = /Compliance/;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

test('an officer reviews the held request: validation, a confirmation step, then a recorded decision', async ({
  page,
  browser,
}) => {
  const held = seedCustomers().sanctioned;
  await signIn(page, OPS);
  await openCustomer(page, held.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByRole('button', { name: 'Start verification' }).click();
  await expect(page.getByText('Needs officer review').first()).toBeVisible({ timeout: 30_000 });
  const requestUrl = page.url();
  // Operations can see the case but not decide it.
  await expect(page.getByRole('heading', { name: 'Officer decision' })).toHaveCount(0);

  const officer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signIn(officer, OFFICER);
  await officer.goto('/queues/reviews');
  await expect(
    officer.getByRole('link', {
      name: requestUrl.split('/').pop()!.slice(0, 8) + '…' + requestUrl.slice(-4),
    }),
  ).toBeVisible();
  await officer.goto(requestUrl);
  await expect(officer.getByRole('heading', { name: 'Officer decision' })).toBeVisible();

  // Too short: refused before anything is sent.
  await officer.getByRole('radio', { name: /Reject/ }).check();
  await officer.getByLabel('Justification').fill('Looks wrong.');
  await officer.getByRole('button', { name: 'Review decision' }).click();
  await expect(officer.getByText(/Write at least 50 characters/)).toBeVisible();

  await officer
    .getByLabel('Justification')
    .fill(
      'Name and list entry are an exact match for a sanctioned person; the account must not be opened.',
    );
  await expect(officer.getByText('Minimum of 50 met.')).toBeVisible();
  await officer.getByRole('button', { name: 'Review decision' }).click();

  const dialog = officer.getByRole('dialog', { name: 'Reject this verification?' });
  await expect(dialog).toBeVisible();
  expect((await new AxeBuilder({ page: officer }).withTags(WCAG).analyze()).violations).toEqual([]);
  await dialog.getByRole('button', { name: 'Reject verification' }).click();

  await expect(officer.getByText('Rejected', { exact: true }).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(officer.getByRole('heading', { name: 'Officer decision' })).toHaveCount(0);
});

test('raising the risk score above 60 moves the customer to the top tier', async ({ page }) => {
  const c = seedCustomers().nigeria;
  await signIn(page, OPS);
  await openCustomer(page, c.externalId);
  await expect(page.getByRole('img', { name: /Risk score 10 out of 100/ })).toBeVisible();

  await page.getByRole('button', { name: 'Recalculate risk' }).click();
  const dialog = page.getByRole('dialog', { name: 'Recalculate risk score' });
  await dialog.getByRole('radio', { name: /Adjust the current score/ }).check();
  await dialog.getByLabel('Reason 1').fill('Adverse media found on review');
  await dialog.getByLabel('Points', { exact: true }).fill('60');
  await dialog.getByRole('button', { name: 'Apply changes' }).click();

  await expect(dialog.getByRole('status')).toContainText('from 10 to 70');
  await expect(dialog.getByRole('status')).toContainText('CBN Tier 3');
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('img', { name: /Risk score 70 out of 100/ })).toBeVisible();
  await expect(page.getByText(/Above the threshold of 60/)).toBeVisible();
});

test('a manual escalation offers only higher tiers and records the move', async ({ page }) => {
  const c = seedCustomers().nigeria;
  await signIn(page, OPS);
  await openCustomer(page, c.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByRole('button', { name: 'Start verification' }).click();
  await expect(page.getByText('Verified').first()).toBeVisible({ timeout: 30_000 });

  await page.getByRole('button', { name: 'Escalate tier' }).click();
  const dialog = page.getByRole('dialog', { name: 'Escalate to a higher tier' });
  expect((await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations).toEqual([]);
  await expect(dialog.getByRole('option', { name: 'CBN Tier 1' })).toHaveCount(0);
  await dialog.getByLabel('Move to').selectOption('CBN_TIER_3');
  await dialog.getByLabel('Reason').fill('Customer has a large cash business');
  await dialog.getByRole('button', { name: 'Escalate', exact: true }).click();
  await expect(dialog.getByRole('status')).toContainText('from CBN Tier 2 to CBN Tier 3');
});

function shortId(id: string): string {
  return `${id.slice(0, 8)}…${id.slice(-4)}`;
}

test('an officer clears a sanctions match: the name is hidden until shown, and the decision needs a justification and a confirmation', async ({
  page,
  browser,
}) => {
  const held = seedCustomers().sanctioned;
  await signIn(page, OPS);
  await openCustomer(page, held.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByRole('button', { name: 'Start verification' }).click();
  await expect(page.getByText('Needs officer review').first()).toBeVisible({ timeout: 30_000 });

  const officer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signIn(officer, OFFICER);
  await officer.goto('/queues/aml');
  const row = officer
    .getByRole('row')
    .filter({ has: officer.getByRole('link', { name: shortId(held.customerId) }) });
  await expect(row).toBeVisible();

  // Personal data from the sanctions list is not on the page until asked for.
  expect(await officer.content()).not.toContain('Sanctioned Test Person');
  await row.getByRole('button', { name: 'Show name' }).click();
  await expect(row).toContainText('Sanctioned Test Person');
  expect((await new AxeBuilder({ page: officer }).withTags(WCAG).analyze()).violations).toEqual([]);

  await row.getByRole('button', { name: 'Review' }).click();
  const dialog = officer.getByRole('dialog', { name: 'Review sanctions match' });
  await dialog.getByRole('radio', { name: /Clear/ }).check();
  await dialog.getByLabel('Justification').fill('Different person.');
  await dialog.getByRole('button', { name: 'Review decision' }).click();
  await expect(dialog.getByText(/Write at least 50 characters/)).toBeVisible();

  await dialog
    .getByLabel('Justification')
    .fill(
      'Date of birth and nationality on the list entry do not match the customer; confirmed against the BVN record.',
    );
  await dialog.getByRole('button', { name: 'Review decision' }).click();
  await expect(officer.getByRole('dialog', { name: 'Record this decision?' })).toBeVisible();
  await officer.getByRole('button', { name: 'Clear match' }).click();
  await expect(officer.getByRole('status')).toContainText('cleared');
  await officer.getByRole('button', { name: 'Done' }).click();

  await expect(row).toHaveCount(0);
  await officer.getByRole('button', { name: 'Cleared', exact: true }).click();
  await expect(
    officer
      .getByRole('row')
      .filter({ has: officer.getByRole('link', { name: shortId(held.customerId) }) }),
  ).toBeVisible();
});

test('batch classification previews its consequences and stays locked until FREEZE is typed', async ({
  browser,
}) => {
  // Make sure at least one high-confidence match is pending.
  const ops = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  const held = seedCustomers().sanctioned;
  await signIn(ops, OPS);
  await openCustomer(ops, held.externalId);
  await ops.getByRole('link', { name: 'Start verification' }).click();
  await ops.getByRole('button', { name: 'Start verification' }).click();
  await expect(ops.getByText('Needs officer review').first()).toBeVisible({ timeout: 30_000 });

  const officer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signIn(officer, OFFICER);
  await officer.goto('/queues/aml');
  await officer.getByRole('button', { name: 'Classify pending matches' }).click();
  const dialog = officer.getByRole('dialog', { name: 'Classify pending matches' });
  await expect(dialog).toContainText('accounts frozen and suspicious-transaction tasks created');
  expect((await new AxeBuilder({ page: officer }).withTags(WCAG).analyze()).violations).toEqual([]);

  const run = dialog.getByRole('button', { name: /^Classify \d+ matches$/ });
  await expect(run).toBeDisabled();
  await dialog.getByLabel('Type FREEZE to confirm').fill('FREE');
  await expect(run).toBeDisabled();
  await dialog.getByLabel('Type FREEZE to confirm').fill('FREEZE');
  await expect(run).toBeEnabled();
  await run.click();
  await expect(dialog.getByRole('status')).toContainText(/Classified \d+ matches/, {
    timeout: 60_000,
  });
  await expect(dialog.getByRole('status')).toContainText('accounts frozen');
});

test('the audit trail shows a chain of events, keeps details hidden, and the chain check reports no break', async ({
  page,
}) => {
  const c = seedCustomers().nigeria;
  await signIn(page, OPS);
  await openCustomer(page, c.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByRole('button', { name: 'Start verification' }).click();
  await expect(page.getByText('Verified').first()).toBeVisible({ timeout: 30_000 });

  await page.goto(`/audit/${c.customerId}`, { waitUntil: 'networkidle' });
  const rail = page.getByRole('list', { name: 'Audit events, oldest first' });
  await expect(rail.getByRole('listitem').first()).toBeVisible();
  expect(await rail.getByRole('listitem').count()).toBeGreaterThan(2);
  await expect(rail.getByRole('button', { name: 'Show details' }).first()).toBeVisible();
  await expect(rail).toContainText('chain not checked yet');

  await page.getByRole('button', { name: 'Check the chain' }).click();
  await expect(page.getByText('No break detected in the covered fields')).toBeVisible();
  await expect(rail).toContainText('chain check passed');
  await page.getByText('What this check covers').click();
  await expect(page.getByText(/not proof that nothing else was altered/)).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(WCAG).analyze()).violations).toEqual([]);

  // Filters reach the API: an event type that does not exist yields the empty state.
  await page.getByText('Filter events').click();
  await page.getByLabel('Event type').fill('NoSuchEvent');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText('No events match these filters')).toBeVisible();
});

test('an officer builds an inspection report from pasted IDs and downloads it', async ({
  browser,
}) => {
  const c = seedCustomers().nigeria;
  const officer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signIn(officer, OFFICER);
  await officer.goto('/reports/rbi', { waitUntil: 'networkidle' });

  await officer.getByLabel('Customer IDs').fill(`${c.customerId}\nnot-an-id`);
  await expect(officer.getByText(/1 entry is not a customer ID: not-an-id/)).toBeVisible();
  await expect(officer.getByRole('button', { name: 'Build report' })).toBeDisabled();

  await officer.getByLabel('Customer IDs').fill(c.customerId);
  await officer.getByRole('button', { name: 'Build report' }).click();
  await expect(officer.getByRole('heading', { name: 'Report for 1 customer' })).toBeVisible();
  await expect(officer.getByRole('table', { name: 'Inspection report' })).toContainText(
    'No break detected',
  );
  expect((await new AxeBuilder({ page: officer }).withTags(WCAG).analyze()).violations).toEqual([]);

  const download = officer.waitForEvent('download');
  await officer.getByRole('button', { name: 'Download JSON' }).click();
  expect((await download).suggestedFilename()).toMatch(/^rbi-inspection-\d{4}-\d{2}-\d{2}\.json$/);
});

async function signInAsCustomer(page: import('@playwright/test').Page, customerId: string) {
  await page.goto('/sign-in');
  await page.getByRole('radio', { name: /^Customer/ }).check();
  await page.getByLabel(/Customer ID/).fill(customerId);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your verification' })).toBeVisible();
}

test('a customer sees their own progress, uploads a document, and cannot reach staff pages', async ({
  page,
  browser,
}) => {
  const c = seedCustomers().india;
  await signIn(page, OPS);
  await openCustomer(page, c.externalId);
  await page.getByRole('link', { name: 'Start verification' }).click();
  await page.getByLabel(/Loan amount/).fill('30000');
  await page.getByRole('button', { name: 'Start verification' }).click();
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);

  const customer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signInAsCustomer(customer, c.customerId);
  await expect(customer.getByText('Waiting for documents').first()).toBeVisible();
  await expect(customer.getByRole('listitem').filter({ hasText: 'Aadhaar' })).toContainText(
    'Needed',
  );
  // Customers get no staff controls, steps or links.
  await expect(customer.getByRole('heading', { name: 'Verification steps' })).toHaveCount(0);
  await expect(customer.getByRole('heading', { name: 'Other actions' })).toHaveCount(0);
  await expect(customer.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveCount(2);
  expect((await new AxeBuilder({ page: customer }).withTags(WCAG).analyze()).violations).toEqual(
    [],
  );

  await customer
    .getByLabel('File')
    .setInputFiles({ name: 'aadhaar.png', mimeType: 'image/png', buffer: TINY_PNG });
  await customer.getByRole('button', { name: 'Upload document' }).click();
  await expect(customer.getByText('Verified').first()).toBeVisible({ timeout: 60_000 });

  await customer.goto('/customers');
  await expect(customer).toHaveURL(/\/forbidden$/);
  const direct = await customer.request.get('/api/bff/customers');
  expect(direct.status()).toBe(403);
});

test('erasure end to end: the customer asks, an officer evaluates behind a typed confirmation, and the customer sees the outcome', async ({
  browser,
}) => {
  const c = seedCustomers().nigeria;
  const customer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signInAsCustomer(customer, c.customerId);

  await customer.getByRole('button', { name: 'Request erasure of my data' }).click();
  const ask = customer.getByRole('dialog', { name: 'Request erasure of your data' });
  expect((await new AxeBuilder({ page: customer }).withTags(WCAG).analyze()).violations).toEqual(
    [],
  );
  await ask.getByRole('button', { name: 'Send request' }).click();
  await expect(ask.getByRole('status')).toContainText('received');
  await ask.getByRole('button', { name: 'Done' }).click();
  await expect(customer.getByRole('list', { name: 'Your erasure requests' })).toContainText(
    'A compliance officer will review it',
  );
  await expect(customer.getByRole('button', { name: 'Request erasure of my data' })).toBeDisabled();

  const officer = await (await browser.newContext({ baseURL: 'http://localhost:3101' })).newPage();
  await signIn(officer, OFFICER);
  await officer.goto('/erasure');
  const row = officer
    .getByRole('row')
    .filter({ has: officer.getByRole('link', { name: shortId(c.customerId) }) });
  await row.getByRole('link').first().click();
  await expect(officer.getByRole('heading', { name: 'Evaluate and execute' })).toBeVisible();

  await officer.getByRole('button', { name: 'Evaluate request' }).click();
  const dialog = officer.getByRole('dialog', { name: 'Evaluate this erasure request' });
  await expect(dialog).toContainText('Uploaded documents and the audit trail are kept');
  const run = dialog.getByRole('button', { name: 'Execute erasure' });
  await expect(run).toBeDisabled();
  await dialog.getByLabel('Type ERASE to confirm').fill('ERASE');
  await expect(run).toBeEnabled();
  await run.click();
  await expect(dialog.getByRole('status').locator('blockquote')).not.toBeEmpty({ timeout: 30_000 });
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(officer.getByRole('heading', { name: 'Legal holds' })).toBeVisible();

  await customer.reload();
  await expect(customer.getByRole('list', { name: 'Your erasure requests' })).toContainText(
    /Some of your data|Approved|Done|can’t erase/,
  );
});
