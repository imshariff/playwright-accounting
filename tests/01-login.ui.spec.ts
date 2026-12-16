import { test, expect } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';

// 01 · Start here. All actions and checks in this file come from Playwright.
test('01-01 Show an error for a wrong password', async ({ page }) => {
  // 1. Open the sign-in form.
  await page.goto('/login');

  // 2. Use a real demo email with a wrong password.
  await page.getByLabel('Email').fill(demoCredentials.email);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();

  // 3. Check the message and confirm we stayed on the login page.
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await expect(page).toHaveURL(/\/login$/);
});

test('01-02 Sign out and check that the workspace requires login', { tag: '@smoke' }, async ({ page }) => {
  // 1. Sign in with the demo account.
  await page.goto('/login');
  const loginHeading = page.getByRole('heading', { name: 'Sign in to your ledger' });
  await expect(loginHeading).toBeVisible();
  await page.getByLabel('Email').fill(demoCredentials.email);
  await page.getByLabel('Password').fill(demoCredentials.password);
  await page.getByRole('button', { name: 'Sign in' }).click();

  // 2. Confirm the account can open the workspace.
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.getByRole('heading', { name: 'Accounting workspace' })).toBeVisible();

  // 3. Sign out. Opening the same address should send us back to login.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(loginHeading).toBeVisible();
  await page.goto('/workspace');
  await expect(page).toHaveURL(/\/login$/);
});
