import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';

// 06 · Reconcile means match a recorded payment to its invoice.
test('06-01 Record payment twice and match the invoice once', { tag: '@smoke' }, async ({ api }) => {
  // 1. Save an open invoice. Matching before payment should fail.
  const invoice = await createInvoiceViaApi(api, {
    reference: 'PAY-101', customer: 'City Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  const tooEarly = await api.put('/api/invoices/PAY-101/reconciliation');
  expect(tooEarly.status()).toBe(409);
  expect(await tooEarly.json()).toEqual({ error: 'Only paid invoices can move to reconciled.' });

  // 2. Repeat the same PUT. Both replies should show the same paid invoice.
  const first = await api.put('/api/invoices/PAY-101/payment');
  expect(first.status()).toBe(200);
  const paidInvoice = { ...invoice, status: 'Paid' };
  expect(await first.json()).toEqual(paidInvoice);

  const second = await api.put('/api/invoices/PAY-101/payment');
  expect(second.status()).toBe(200);
  expect(await second.json()).toEqual(paidInvoice);

  // 3. Match the payment, then check what the server saved.
  const matched = await api.put('/api/invoices/PAY-101/reconciliation');
  expect(matched.status()).toBe(200);
  expect(await matched.json()).toEqual({ ...invoice, status: 'Reconciled' });

  const saved = await api.get('/api/invoices/PAY-101');
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
});
