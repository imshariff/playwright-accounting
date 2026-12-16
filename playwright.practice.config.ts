import { defineConfig, devices } from '@playwright/test';
import config from './playwright.config';

// Keep practice files out of the regression count and the deliberate retry exercise.
export default defineConfig({
  ...config,
  testDir: './exercises',
  testMatch: ['**/direct-invoice.spec.ts', '**/zero-tax.spec.ts'],
  outputDir: 'test-results-practice',
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report-practice' }],
  ],
  projects: [{ name: 'practice-chromium', use: devices['Desktop Chrome'] }],
});
