import { expect, test as base, type APIRequestContext } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { AccountingApi } from './api/accounting-api';
import { WorkspacePage } from './pages/workspace.page';

type Fixtures = {
  api: AccountingApi;
  signedIn: { api: AccountingApi; workspace: WorkspacePage };
};

async function withSignedInApi(
  request: APIRequestContext,
  use: (api: AccountingApi) => Promise<void>,
): Promise<void> {
  const api = new AccountingApi(request);
  const login = await api.signIn(demoCredentials);
  expect(login.status(), 'Open a test ledger').toBe(201);

  try {
    // Playwright runs the dependent test during use(). Keep its session active until it finishes.
    await use(api);
  } finally {
    const logout = await api.signOut();
    expect(logout.status(), 'Release the test ledger').toBe(204);
  }
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    // Standalone API tests get their own cookies and can run without a browser.
    await withSignedInApi(request, use);
  },
  signedIn: async ({ page }, use) => {
    // page.request and the page share cookies, so an API seed appears in the browser ledger.
    await withSignedInApi(page.request, async (api) => {
      const workspace = new WorkspacePage(page);
      await use({ api, workspace });
    });
  },
});

export { expect };
