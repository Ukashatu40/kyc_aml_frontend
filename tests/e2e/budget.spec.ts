import { expect, test } from '@playwright/test';
import { gzipSync } from 'node:zlib';

/** Initial route JavaScript budget, gzipped. A regression here makes every page slower to start. */
const BUDGET_KB = 180;
const ID = '3f2b8c1e-5a7d-4e9a-8d1c-0b6e4a2f9c11';
const ROUTES = [
  '/sign-in',
  '/',
  '/system',
  '/customers',
  `/customers/${ID}`,
  '/requests',
  `/requests/${ID}`,
  `/audit/${ID}`,
  '/queues/aml',
  '/reports/rbi',
  '/erasure',
];

test('every route ships at most 180 kB of gzipped JavaScript before it has loaded', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'the bundle does not differ by device');
  test.setTimeout(120_000);

  const seed = await browser.newContext();
  const sp = await seed.newPage();
  await sp.goto('/sign-in', { waitUntil: 'networkidle' });
  await sp.getByRole('radio', { name: /Compliance/ }).check();
  await sp.getByRole('button', { name: 'Sign in' }).click();
  await sp.waitForURL((u) => !u.pathname.startsWith('/sign-in'));
  const state = await seed.storageState();
  await seed.close();

  const over: string[] = [];
  for (const path of ROUTES) {
    const context = await browser.newContext(path === '/sign-in' ? {} : { storageState: state });
    const page = await context.newPage();
    const jobs: Array<Promise<number>> = [];
    const seen = new Set<string>();
    let loaded = false;
    page.on('response', (r) => {
      if (loaded || !/\.js(\?|$)/.test(r.url()) || seen.has(r.url())) return;
      seen.add(r.url());
      jobs.push(
        r
          .body()
          .then((b) => gzipSync(b).length)
          .catch(() => 0),
      );
    });
    page.on('load', () => {
      loaded = true;
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    const kb = (await Promise.all(jobs)).reduce((a, n) => a + n, 0) / 1024;
    if (kb > BUDGET_KB) over.push(`${path}: ${kb.toFixed(1)} kB`);
    await context.close();
  }
  expect(over, `routes over ${BUDGET_KB} kB gzipped`).toEqual([]);
});
