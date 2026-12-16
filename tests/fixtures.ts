import { expect, test as base, type APIRequestContext } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { AccountingApi } from './api/accounting-api';
import { WorkspacePage } from './pages/workspace.page';

type Fixtures = {
  api: AccountingApi;
  signedInSession: { api: AccountingApi; workspace: WorkspacePage };
};

async function signInForTest(request: APIRequestContext): Promise<AccountingApi> {
  const api = new AccountingApi(request);
  const login = await api.signIn(demoCredentials);
  expect(login.status(), 'Open a test session').toBe(201);
  return api;
}

async function signOutAfterTest(api: AccountingApi): Promise<void> {
  const logout = await api.signOut();
  expect(logout.status(), 'Close the test session').toBe(204);
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    // The request fixture has its own cookies and runs without a browser.
    const api = await signInForTest(request);
    try {
      // use gives the test its client. It resolves when the test finishes.
      await use(api);
    } finally {
      await signOutAfterTest(api);
    }
  },

  signedInSession: async ({ page }, use) => {
    // page.request shares cookies with the page, so API-created invoices appear in the UI.
    const api = await signInForTest(page.request);
    try {
      const workspace = new WorkspacePage(page);
      // This object becomes signedInSession in the test.
      await use({ api, workspace });
    } finally {
      // Playwright resumes here after the test, even when an assertion fails.
      await signOutAfterTest(api);
    }
  },
});

export { expect };
