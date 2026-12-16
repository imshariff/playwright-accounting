/**
 * Practice invoice state changes through PUT and GET. Check the rejected early match and
 * safely repeat the payment request.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Record payment twice and check the final matched status', { tag: '@smoke' }, async ({ api }) => {
  const invoice = await test.step('Save an open invoice', () => api.seedInvoice(buildInvoiceData()));

  await test.step('Try to match before payment and check HTTP 409', async () => {
    const response = await api.matchPayment(invoice.reference);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: 'Only paid invoices can move to reconciled.' });
  });

  await test.step('Record payment twice and check both replies', async () => {
    const paid = await api.recordPayment(invoice.reference);
    expect(paid.status()).toBe(200);
    expect(await paid.json()).toEqual({ ...invoice, status: 'Paid' });

    const repeated = await api.recordPayment(invoice.reference);
    expect(repeated.status()).toBe(200);
    expect(await repeated.json()).toEqual({ ...invoice, status: 'Paid' });
  });

  await test.step('Match the payment and read back the saved status', async () => {
    const matched = await api.matchPayment(invoice.reference);
    expect(matched.status()).toBe(200);
    expect(await matched.json()).toEqual({ ...invoice, status: 'Reconciled' });

    const saved = await api.getInvoice(invoice.reference);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});
