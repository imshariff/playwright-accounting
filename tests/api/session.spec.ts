import { demoCredentials } from '../../demo/contracts';
import { AccountingApi } from '../support/accounting-api';
import { expect, test } from '../support/fixtures';

test('requires a session to read invoices', { tag: '@smoke' }, async ({ request }) => {
  const response = await new AccountingApi(request).listInvoices();

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: 'Sign in to access your ledger.' });
});

test('creates an authenticated cookie and revokes it on logout', async ({ request }) => {
  const api = new AccountingApi(request);
  const login = await api.signIn(demoCredentials);

  expect(login.status()).toBe(201);
  expect(await login.json()).toEqual({ email: demoCredentials.email });
  expect(login.headers()['set-cookie']).toContain('HttpOnly');
  expect((await api.session()).status()).toBe(200);

  const logout = await api.signOut();

  expect(logout.status()).toBe(204);
  expect((await api.session()).status()).toBe(401);
});
