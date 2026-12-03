import { expect, test as base, type APIRequestContext } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { AccountingApi } from './api/accounting-api';
import { WorkspacePage } from './pages/workspace.page';

type Fixtures = {
  api: AccountingApi;
  signedIn: { api: AccountingApi; workspace: WorkspacePage };
};

async function openTestSession(request: APIRequestContext): Promise<AccountingApi> {
  const api = new AccountingApi(request);
  const login = await api.signIn(demoCredentials);
  expect(login.status(), 'Open a test session').toBe(201);
  return api;
}

async function closeTestSession(api: AccountingApi): Promise<void> {
  const logout = await api.signOut();
  expect(logout.status(), 'Close the test session').toBe(204);
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    // The request fixture has its own cookies and runs without a browser.
    const api = await openTestSession(request);
    try {
      // use gives the test its client. It resolves when the test finishes.
      await use(api);
    } finally {
      await closeTestSession(api);
    }
  },

  signedIn: async ({ page }, use) => {
    // page.request shares cookies with the page, so API-created invoices appear in the UI.
    const api = await openTestSession(page.request);
    try {
      const workspace = new WorkspacePage(page);
      await use({ api, workspace });
    } finally {
      // Cleanup still runs when a test step throws.
      await closeTestSession(api);
    }
  },
});

export { expect };
