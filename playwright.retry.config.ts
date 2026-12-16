import { defineConfig, devices } from '@playwright/test';
import config from './playwright.config';

// Keep the deliberate first-attempt failure out of the main suite and its reports.
export default defineConfig({
  ...config,
  testDir: './exercises',
  testMatch: '**/retry.spec.ts',
  outputDir: 'test-results-retry',
  fullyParallel: false,
  workers: 1,
  retries: 1,
  failOnFlakyTests: false,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report-retry' }],
    ['./tests/reporters/run-summary.ts', { outputFile: 'reports/retry-demo.json' }],
  ],
  projects: [{ name: 'retry-chromium', use: devices['Desktop Chrome'] }],
});
