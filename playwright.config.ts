import { defineConfig, devices } from '@playwright/test';
import { accountingPort } from './demo/runtime';

const isCI = process.env.CI === 'true' || process.env.CI === '1';
const baseURL = `http://127.0.0.1:${accountingPort()}`;

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: isCI ? 2 : 4,
  retries: isCI ? 1 : 0,
  forbidOnly: true,
  failOnFlakyTests: true,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [
    [isCI ? 'line' : 'list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'reports/junit.xml' }],
    ['./tests/reporters/run-summary.ts', { outputFile: 'reports/run-summary.json' }],
  ],
  use: {
    baseURL,
    locale: 'en-US',
    timezoneId: 'UTC',
    actionTimeout: 8_000,
    navigationTimeout: 15_000,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
  },
  webServer: {
    command: 'npm run demo',
    url: `${baseURL}/health`,
    timeout: 60_000,
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    stderr: 'pipe',
  },
  projects: [
    { name: 'api', testMatch: '**/api/**/*.spec.ts' },
    { name: 'chromium', testMatch: '**/ui/**/*.spec.ts', use: devices['Desktop Chrome'] },
    { name: 'firefox', testMatch: '**/ui/**/*.spec.ts', use: devices['Desktop Firefox'] },
    { name: 'webkit', testMatch: '**/ui/**/*.spec.ts', use: devices['Desktop Safari'] },
  ],
});
