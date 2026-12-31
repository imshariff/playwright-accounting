import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';
import { demoCredentials } from '../demo/contracts';

// 13 · Even the same email gets a separate invoice list for each login in this demo.
test('13-01 Reuse a reference in two sessions without mixing customers', async ({ api, playwright, baseURL }) => {
  // 1. Save an invoice in the first signed-in session.
  const first = await createInvoiceViaApi(api, {
    reference: 'INV-101', customer: 'River Books', subtotal: '125.00', taxCode: 'STANDARD',
  });

  // 2. Open a second client with its own cookies and sign in again.
  const second = await playwright.request.newContext({ baseURL });
  try {
    const login = await second.post('/api/session', { data: demoCredentials });
    expect(login.status()).toBe(201);
    const list = await second.get('/api/invoices');
    expect(list.status()).toBe(200);
    expect(await list.json()).toEqual({ invoices: [] });

    // 3. Save the same reference for another customer in the second session.
    const other = await createInvoiceViaApi(second, {
      reference: 'INV-101', customer: 'City Books', subtotal: '125.00', taxCode: 'STANDARD',
    });
    expect(other.customer).toBe('City Books');

    // 4. The first session must still return its original invoice.
    const saved = await api.get('/api/invoices/INV-101');
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toEqual(first);
  } finally {
    // The api fixture cleans up the first session. Always dispose of our second client.
    await second.delete('/api/session').finally(() => second.dispose());
  }
});
