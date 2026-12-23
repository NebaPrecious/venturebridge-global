import { workspaceRoot } from '@nx/devkit';
import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests for the web app, on the installed Google Chrome (no browser download).
 * Starts its own API on 3002 (test database, Redis database 2) and web app on 4300, so it never touches the
 * development servers on 3001 and 4200. Do not run at the same time as `api:e2e`: both use the test database.
 */
const TEST_DATABASE_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgresql://venturebridge:venturebridge@localhost:5433/venturebridge_test?schema=public';

export default defineConfig({
  testDir: './src',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  globalSetup: './global-setup.ts',
  globalTeardown: './global-teardown.ts',
  outputDir: '../../dist/.playwright/apps/web-e2e/test-output',
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: 'http://localhost:4300',
    viewport: { width: 360, height: 740 },
    locale: 'en-US',
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'npx nx run api:build && node dist/apps/api/main.js',
      cwd: workspaceRoot,
      url: 'http://localhost:3002/api/me',
      // Playwright counts a 401 as ready, which is what /api/me answers when signed out.
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        NODE_ENV: 'test',
        PORT: '3002',
        LOG_LEVEL: 'warn',
        DATABASE_URL: TEST_DATABASE_URL,
        REDIS_URL: process.env['TEST_E2E_REDIS_URL'] ?? 'redis://localhost:6379/2',
        WEB_APP_ORIGIN: 'http://localhost:4300',
        EMAIL_TRANSPORT: 'smtp',
        EMAIL_FROM: 'VentureBridge Global <no-reply@example.com>',
        SMTP_HOST: 'localhost',
        SMTP_PORT: '1025',
      },
    },
    {
      command: 'npx nx serve web --configuration=e2e',
      cwd: workspaceRoot,
      url: 'http://localhost:4300',
      reuseExistingServer: false,
      timeout: 180_000,
      // Nx loads the root .env into this task, and its PORT (the API's, 3001) would otherwise win.
      env: { PORT: '4300' },
    },
  ],
  projects: [{ name: 'chrome' }],
});
