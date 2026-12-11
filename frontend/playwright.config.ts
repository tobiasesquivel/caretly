import { defineConfig, devices } from '@playwright/test';

const ports = {
  E2E_WEB_PORT: '4351',
  E2E_API_PORT: '8151',
  E2E_DB_PORT: '5451',
  E2E_MAILPIT_UI_PORT: '8051',
  E2E_MAILPIT_SMTP_PORT: '1051',
};
Object.assign(process.env, ports);
process.env['MAILPIT_URL'] = `http://localhost:${ports.E2E_MAILPIT_UI_PORT}`;
const baseURL = `http://localhost:${ports.E2E_WEB_PORT}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../artifacts/playwright-report' }]],
  outputDir: '../artifacts/playwright-results',
  globalTeardown: './e2e/teardown.ts',
  webServer: [
    {
      name: 'api',
      command: 'node scripts/e2e-stack.mjs api',
      url: `http://localhost:${ports.E2E_API_PORT}/api/v1/health/ready`,
      reuseExistingServer: false,
      timeout: 300_000,
    },
    {
      name: 'web',
      command: `npx ng serve --port ${ports.E2E_WEB_PORT}`,
      url: baseURL,
      env: { API_URL: `http://localhost:${ports.E2E_API_PORT}` },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
  use: {
    baseURL,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /mobile\.spec\.ts/ },
    { name: 'mobile', use: { ...devices['iPhone 14'], browserName: 'chromium' }, testMatch: /mobile\.spec\.ts/ },
  ],
});
