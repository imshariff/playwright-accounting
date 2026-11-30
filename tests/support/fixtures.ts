import { expect, test as base, type APIRequestContext } from '@playwright/test';
import { demoCredentials } from '../../demo/contracts';
import { WorkspacePage } from '../pages/workspace.page';
import { AccountingApi } from './accounting-api';

type Fixtures = {
  api: AccountingApi;
  accounting: { api: AccountingApi; workspace: WorkspacePage };
};

async function withSession(request: APIRequestContext, use: (api: AccountingApi) => Promise<void>): Promise<void> {
  const api = new AccountingApi(request);
  const response = await api.signIn(demoCredentials);
  expect(response.status(), 'Open an isolated demo ledger').toBe(201);
  try {
    await use(api);
  } finally {
    const logout = await api.signOut();
    expect(logout.status(), 'Release the demo ledger').toBe(204);
  }
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await withSession(request, use);
  },
  accounting: async ({ page }, use) => {
    await withSession(page.request, (api) => use({ api, workspace: new WorkspacePage(page) }));
  },
});

export { expect };
