import { test, expect } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { LoginPage } from './pages/LoginPage';
import { InvoicePage } from './pages/InvoicePage';

// Remove any session left open if a test fails.
test.afterEach(async ({ page }) => {
  const logout = await page.request.delete('/api/session');
  expect(logout.status()).toBe(204);
});


// 01 · Start with new LoginPage(page). F12 on signIn takes you to LoginPage.ts.
test('01-01 Show an error for a wrong password', async ({ page }) => {
  const loginPage = new LoginPage(page);

  // 1. Open login and enter a wrong password.
  await loginPage.open();
  await loginPage.signIn(demoCredentials.email, 'wrong-password');

  // 2. Check the error. We must stay on the login page.
  await expect(loginPage.error).toHaveText('Email or password is incorrect.');
  await expect(page).toHaveURL(/\/login$/);
});

test('01-02 Sign in, then sign out', { tag: '@smoke' }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  const invoicePage = new InvoicePage(page);

  // 1. Sign in with the correct email and password.
  await loginPage.open();
  await loginPage.signIn(demoCredentials.email, demoCredentials.password);
  await expect(invoicePage.heading).toBeVisible();

  // 2. Sign out and check that the workspace is protected.
  await invoicePage.signOut();
  await expect(loginPage.heading).toBeVisible();
  await invoicePage.open();
  await expect(page).toHaveURL(/\/login$/);
});
