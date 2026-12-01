import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;

/**
 * End-to-end tests drive the real game in Chromium against the dev server (which enables the
 * `?waves=short&speed=N` test scenarios and `window.__KD__` probes) and a real API + Postgres.
 * Locally, already running servers are reused.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: 'http://localhost:5180',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm --filter @kd/api exec tsx src/server.ts',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: !CI,
      timeout: 60_000,
      env: {
        DATABASE_URL:
          process.env.E2E_DATABASE_URL ??
          'postgres://kingdom:kingdom@localhost:5433/kingdom_defense',
        JWT_SECRET: process.env.E2E_JWT_SECRET ?? 'e2e-only-secret-that-is-at-least-32-characters',
        RATE_LIMIT_ENABLED: 'false',
        LOG_LEVEL: 'warn',
      },
    },
    {
      command: 'pnpm --filter @kd/web exec vite --port 5180 --strictPort',
      url: 'http://localhost:5180',
      reuseExistingServer: !CI,
      timeout: 60_000,
    },
  ],
});
