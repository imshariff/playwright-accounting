/**
 * Practice a guest login with labelled fields, form submission, URL assertions, and a
 * visible error alert.
 */

import { expect, test } from '@playwright/test';
import { demoCredentials } from '../../demo/contracts';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';

test('Sign in, sign out and check that the workspace requires login', { tag: '@smoke' }, async ({ page }) => {
  const login = new LoginPage(page);
  const workspace = new WorkspacePage(page);

  await test.step('Open the login page', async () => {
    await login.open();
    await expect(login.heading).toBeVisible();
  });

  await test.step('Sign in and check the workspace', async () => {
    await login.signIn(demoCredentials);
    await expect(workspace.heading).toBeVisible();
    await expect(page).toHaveURL(/\/workspace$/);
  });

  await test.step('Sign out and try to return', async () => {
    await workspace.signOutButton.click();
    await expect(login.heading).toBeVisible();
    await workspace.open();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test('Show an error for a wrong password', async ({ page }) => {
  const login = new LoginPage(page);

  await test.step('Enter the wrong password', async () => {
    await login.open();
    await login.signIn({ ...demoCredentials, password: 'incorrect-password' });
  });

  await test.step('Check the error and login URL', async () => {
    await expect(login.error).toHaveText('Email or password is incorrect.');
    await expect(page).toHaveURL(/\/login$/);
  });
});
