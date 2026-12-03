/**
 * Practice a guest login with labelled fields, form submission, URL assertions, and a
 * visible error alert.
 */

import { expect, test } from '@playwright/test';
import { demoCredentials } from '../../demo/contracts';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';

test('Login form and URL assertions verify sign-in, sign-out, and the protected-page redirect', { tag: '@smoke' }, async ({ page }) => {
  const login = new LoginPage(page);
  const workspace = new WorkspacePage(page);

  await test.step('Open the login page as a guest', async () => {
    await login.open();
    await expect(login.heading).toBeVisible();
  });

  await test.step('Fill in the demo credentials and submit', async () => {
    await login.signIn(demoCredentials);
    await expect(workspace.heading).toBeVisible();
    await expect(page).toHaveURL(/\/workspace$/);
  });

  await test.step('Sign out and try to reopen the protected workspace', async () => {
    await workspace.signOutButton.click();
    await expect(login.heading).toBeVisible();
    await workspace.open();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test('Invalid password shows a form alert and keeps the login URL', async ({ page }) => {
  const login = new LoginPage(page);

  await test.step('Submit the login form with an incorrect password', async () => {
    await login.open();
    await login.signIn({ ...demoCredentials, password: 'incorrect-password' });
  });

  await test.step('Verify the form error and login URL', async () => {
    await expect(login.error).toHaveText('Email or password is incorrect.');
    await expect(page).toHaveURL(/\/login$/);
  });
});
