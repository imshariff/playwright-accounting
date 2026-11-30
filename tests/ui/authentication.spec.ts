import { demoCredentials } from '../../demo/contracts';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';
import { expect, test } from '../support/fixtures';

test('an analyst signs in and signs out through the UI', { tag: '@smoke' }, async ({ page }) => {
  const login = new LoginPage(page);
  const workspace = new WorkspacePage(page);

  await test.step('Sign in using the demo account', async () => {
    await login.open();
    await login.signIn(demoCredentials);
    await expect(workspace.heading).toBeVisible();
    await expect(page).toHaveURL(/\/workspace$/);
  });

  await test.step('Sign out and verify the protected page redirects', async () => {
    await workspace.signOut();
    await expect(login.heading).toBeVisible();
    await workspace.open();
    await expect(page).toHaveURL(/\/login$/);
  });
});

test('invalid credentials show a message and leave the analyst signed out', async ({ page }) => {
  const login = new LoginPage(page);

  await login.open();
  await login.signIn({ ...demoCredentials, password: 'incorrect-password' });

  await expect(login.error).toHaveText('Email or password is incorrect.');
  await expect(page).toHaveURL(/\/login$/);
});
