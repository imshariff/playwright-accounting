import { test, expect } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';

// 03 · Playwright supplies request. These tests run without a browser.
test('03-01 Reject an invoice list request from a guest', { tag: '@smoke' }, async ({ request }) => {
  // 1. Ask for invoices before signing in.
  const response = await request.get('/api/invoices');

  // 2. Check both the status and the reason.
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: 'Sign in to access your ledger.' });
});

test('03-02 Keep the login cookie until sign-out', async ({ request }) => {
  // 1. Sign in once. Playwright keeps the cookie for later calls.
  const login = await request.post('/api/session', { data: demoCredentials });
  expect(login.status()).toBe(201);
  expect(await login.json()).toEqual({ email: demoCredentials.email });
  expect(login.headers()['set-cookie']).toContain('HttpOnly');

  // 2. Check that the same client can read the session.
  const beforeLogout = await request.get('/api/session');
  expect(beforeLogout.status()).toBe(200);

  // 3. Sign out and repeat the same check.
  const logout = await request.delete('/api/session');
  expect(logout.status()).toBe(204);
  const afterLogout = await request.get('/api/session');
  expect(afterLogout.status()).toBe(401);
});
