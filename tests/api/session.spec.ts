/**
 * Practice GET, POST, and DELETE for cookie-based sessions. Check 401, HttpOnly, logout,
 * and separate request contexts.
 */

import { demoCredentials } from '../../demo/contracts';
import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';
import { AccountingApi } from './accounting-api';

test('Require login to list invoices (401)', { tag: '@smoke' }, async ({ request }) => {
  const guestApi = new AccountingApi(request);
  const response = await guestApi.listInvoices();

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: 'Sign in to access your ledger.' });
});

test('Check the login cookie and reject requests after logout', async ({ request }) => {
  const client = new AccountingApi(request);

  await test.step('Sign in and check the session cookie', async () => {
    const response = await client.signIn(demoCredentials);
    expect(response.status()).toBe(201);
    expect(await response.json()).toEqual({ email: demoCredentials.email });
    expect(response.headers()['set-cookie']).toContain('HttpOnly');

    // The same request context sends the cookie on later requests automatically.
    const session = await client.getSession();
    expect(session.status()).toBe(200);
  });

  await test.step('Sign out and check HTTP 401', async () => {
    const logout = await client.signOut();
    expect(logout.status()).toBe(204);

    const session = await client.getSession();
    expect(session.status()).toBe(401);
  });
});

test('Use the same invoice reference in two separate sessions', async ({ api, playwright, baseURL }) => {
  const invoiceData = buildInvoiceData({ reference: 'SAME-REF' });

  const originalInvoice = await test.step('Save an invoice in the first session', () => api.seedInvoice(invoiceData));

  // A standalone request context has a separate cookie jar, even with the same credentials.
  const secondRequest = await playwright.request.newContext({ baseURL });
  const secondApi = new AccountingApi(secondRequest);
  try {
    await test.step('Sign in again in a separate context and check the empty list', async () => {
      const login = await secondApi.signIn(demoCredentials);
      expect(login.status()).toBe(201);

      const list = await secondApi.listInvoices();
      expect(list.status()).toBe(200);
      expect(await list.json()).toEqual({ invoices: [] });
    });

    await test.step('Reuse the reference and check the first invoice is unchanged', async () => {
      const secondInvoice = await secondApi.seedInvoice({ ...invoiceData, customer: 'Separate Ledger' });
      expect(secondInvoice.customer).toBe('Separate Ledger');

      const saved = await api.getInvoice(invoiceData.reference);
      expect(saved.status()).toBe(200);
      expect(await saved.json()).toEqual(originalInvoice);
    });
  } finally {
    // Dispose of the manual context even if the logout request fails.
    await secondApi.signOut().finally(() => secondRequest.dispose());
  }
});
