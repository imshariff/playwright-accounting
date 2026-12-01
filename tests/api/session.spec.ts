import { demoCredentials } from '../../demo/contracts';
import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';
import { AccountingApi } from './accounting-api';

test('requires a session to read invoices', { tag: '@smoke' }, async ({ request }) => {
  const anonymous = new AccountingApi(request);
  const response = await anonymous.listInvoices();

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: 'Sign in to access your ledger.' });
});

test('creates an authenticated cookie and revokes it on logout', async ({ request }) => {
  const client = new AccountingApi(request);

  await test.step('Sign in and verify the session cookie', async () => {
    const response = await client.signIn(demoCredentials);
    expect(response.status()).toBe(201);
    expect(await response.json()).toEqual({ email: demoCredentials.email });
    expect(response.headers()['set-cookie']).toContain('HttpOnly');

    // The same request context sends the cookie on later requests automatically.
    const session = await client.getSession();
    expect(session.status()).toBe(200);
  });

  await test.step('Sign out and verify the session is no longer accepted', async () => {
    const logout = await client.signOut();
    expect(logout.status()).toBe(204);

    const session = await client.getSession();
    expect(session.status()).toBe(401);
  });
});

test('keeps ledgers separate across two API request contexts', async ({ api, playwright, baseURL }) => {
  const draft = invoiceDraft({ reference: 'SAME-REF' });

  const original = await test.step('Save the reference in the first session', () => api.seedInvoice(draft));

  // A standalone request context has a separate cookie jar, even with the same credentials.
  const secondRequest = await playwright.request.newContext({ baseURL });
  const secondApi = new AccountingApi(secondRequest);
  try {
    await test.step('Sign in through the second context and verify that its ledger is empty', async () => {
      const login = await secondApi.signIn(demoCredentials);
      expect(login.status()).toBe(201);

      const list = await secondApi.listInvoices();
      expect(list.status()).toBe(200);
      expect(await list.json()).toEqual({ invoices: [] });
    });

    await test.step('Reuse the same reference and check that the first ledger is unchanged', async () => {
      const independent = await secondApi.seedInvoice({ ...draft, customer: 'Separate Ledger' });
      expect(independent.customer).toBe('Separate Ledger');

      const saved = await api.getInvoice(draft.reference);
      expect(saved.status()).toBe(200);
      expect(await saved.json()).toEqual(original);
    });
  } finally {
    // Dispose of the manual context even if the logout request fails.
    await secondApi.signOut().finally(() => secondRequest.dispose());
  }
});
