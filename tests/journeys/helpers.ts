import { execFileSync } from 'node:child_process';
import { expect, type Page } from '@playwright/test';
import { expectSignedIn } from '../e2e/menu';

export interface SeededCustomer {
  externalId: string;
  customerId: string;
}

/** Creates fresh demo customers (unique references) through the backend's own seed script. */
export function seedCustomers(): {
  india: SeededCustomer;
  nigeria: SeededCustomer;
  sanctioned: SeededCustomer;
} {
  const out = execFileSync('npm', ['run', 'demo', '--', 'seed', '--unique'], {
    cwd: '..',
    encoding: 'utf8',
  });
  const find = (prefix: string): SeededCustomer => {
    const m = new RegExp(`(${prefix}-[0-9a-f]{8})\\s+customerId=([0-9a-f-]{36})`).exec(out);
    if (!m) throw new Error(`seed output did not list ${prefix}:\n${out}`);
    return { externalId: m[1] as string, customerId: m[2] as string };
  };
  return {
    india: find('demo-india-001'),
    nigeria: find('demo-nigeria-001'),
    sanctioned: find('demo-nigeria-sanctioned'),
  };
}

export async function signIn(page: Page, roleName: RegExp) {
  await page.goto('/sign-in');
  await page.getByRole('radio', { name: roleName }).check();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expectSignedIn(page);
}

/** Opens a customer through the search box, as a person would. */
export async function openCustomer(page: Page, externalId: string) {
  // Wait for hydration before typing: a controlled input filled earlier would be reset by React.
  await page.goto('/customers', { waitUntil: 'networkidle' });
  await page.getByRole('searchbox', { name: /Search by customer reference/ }).fill(externalId);
  await page.getByRole('link', { name: new RegExp(externalId) }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Overview' })).toBeVisible();
}

export async function setOutage(page: Page, vendor: string, down: boolean) {
  const res = await page.request.post('/api/bff/simulation/outage', {
    data: { vendor, down },
    headers: { 'x-requested-with': 'kyc-console', origin: `http://localhost:3101` },
  });
  expect(res.status()).toBe(200);
}

// A valid 1x1 PNG, so the upload is a real image rather than arbitrary bytes.
export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
