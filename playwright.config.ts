import { defineConfig, devices } from '@playwright/test';
import { accountingPort } from './demo/runtime';

const isCI = process.env.CI === 'true' || process.env.CI === '1';
const baseURL = `http://127.0.0.1:${accountingPort()}`;

export default defineConfig({
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  // Workers run tests in parallel within one run. --shard splits a project across separate runs.
  fullyParallel: true, // Tests in the same file can also run at the same time.
  workers: isCI ? 2 : 4,
  retries: isCI ? 1 : 0,
  forbidOnly: true,
  // A retry collects evidence, and a retry-only pass still fails the quality gate.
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
  },
  webServer: {
    command: 'npm run demo',
    url: `${baseURL}/health`,
    timeout: 60_000,
    // Each run starts a known demo build with empty server state.
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    stderr: 'pipe',
  },
  projects: [
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/ui', use: devices['Desktop Chrome'] },
    { name: 'firefox', testDir: './tests/ui', use: devices['Desktop Firefox'] },
    { name: 'webkit', testDir: './tests/ui', use: devices['Desktop Safari'] },
  ],
});
