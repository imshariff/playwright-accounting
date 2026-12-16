import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { InvoicePage } from './InvoicePage';

// These are the same two HTTP calls you made in 03-02.
async function signIn(client: APIRequestContext) {
  const login = await client.post('/api/session', { data: demoCredentials });
  expect(login.status(), 'Sign in before the test').toBe(201);
}

async function signOut(client: APIRequestContext) {
  const logout = await client.delete('/api/session');
  expect(logout.status(), 'Sign out after the test').toBe(204);
}

type Fixtures = {
  api: APIRequestContext;
  invoices: InvoicePage;
};

export const test = base.extend<Fixtures>({
  // API tests get a signed-in Playwright request client with its own cookies.
  api: async ({ request }, use) => {
    await signIn(request);
    try {
      await use(request);
    } finally {
      await signOut(request);
    }
  },

  // UI tests use page.request because it shares the browser's cookies.
  invoices: async ({ page }, use) => {
    await signIn(page.request);
    try {
      const invoices = new InvoicePage(page);
      await use(invoices); // The test runs here. It chooses when to open the workspace.
    } finally {
      await signOut(page.request);
    }
  },
});

export { expect };
