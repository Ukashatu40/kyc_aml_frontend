import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
const BACKEND_PORT = 3199;
const DEMO_SECRET = 'e2e-demo-jwt-secret-for-tests-only-0123456789';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      command: 'node tests/e2e/fake-backend.mjs',
      url: `http://localhost:${BACKEND_PORT}/api/v1/health`,
      env: { DEMO_JWT_SECRET: DEMO_SECRET, FAKE_BACKEND_PORT: String(BACKEND_PORT) },
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}/sign-in`,
      env: {
        BACKEND_URL: `http://localhost:${BACKEND_PORT}`,
        DEMO_MODE: 'true',
        DEMO_JWT_SECRET: DEMO_SECRET,
        SESSION_SECRET: 'e2e-session-secret-at-least-32-characters-long',
      },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
