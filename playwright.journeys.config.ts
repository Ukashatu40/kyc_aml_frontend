import { readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/**
 * Journeys against the REAL backend (simulated vendors), not the fake one. This repo lives inside
 * the backend repo, so the backend is started from `..`; it needs Postgres and Redis running and
 * its `.env` in place. Local use only: CI for this folder alone has no backend to start.
 */
const BACKEND_PORT = 3200;
const PORT = 3101;

function readEnv(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1] as string] = (m[2] as string).replace(/^["']|["']$/g, '');
  }
  return out;
}
const backendEnv = readEnv('../.env');

export default defineConfig({
  testDir: 'tests/journeys',
  workers: 1, // the simulated-outage switch is process-wide, so journeys run one at a time
  timeout: 120_000,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run start',
      cwd: '..',
      url: `http://localhost:${BACKEND_PORT}/api/v1/health`,
      env: { ...backendEnv, PORT: String(BACKEND_PORT), VENDOR_MODE: 'simulated' },
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      command: `npm run build && npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}/sign-in`,
      env: {
        BACKEND_URL: `http://localhost:${BACKEND_PORT}`,
        DEMO_MODE: 'true',
        DEMO_JWT_SECRET: backendEnv.JWT_SECRET ?? '',
        SESSION_SECRET: 'journey-session-secret-at-least-32-characters-long',
      },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
