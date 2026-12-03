/**
 * Practice invoice state changes through PUT and GET. Check the rejected early match and
 * safely repeat the payment request.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('PUT payment is safe to repeat and GET confirms the matched invoice', { tag: '@smoke' }, async ({ api }) => {
  const invoice = await test.step('Create the open invoice', () => api.createTestInvoice(newInvoiceData()));

  await test.step('Reject matching until the invoice is paid with HTTP 409', async () => {
    const response = await api.matchPayment(invoice.reference);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: 'Only paid invoices can move to reconciled.' });
  });

  await test.step('Repeat the payment PUT and check the same Paid state', async () => {
    const paid = await api.recordPayment(invoice.reference);
    expect(paid.status()).toBe(200);
    expect(await paid.json()).toEqual({ ...invoice, status: 'Paid' });

    const repeated = await api.recordPayment(invoice.reference);
    expect(repeated.status()).toBe(200);
    expect(await repeated.json()).toEqual({ ...invoice, status: 'Paid' });
  });

  await test.step('Match the paid invoice and GET the saved Reconciled status', async () => {
    const matched = await api.matchPayment(invoice.reference);
    expect(matched.status()).toBe(200);
    expect(await matched.json()).toEqual({ ...invoice, status: 'Reconciled' });

    const saved = await api.getInvoice(invoice.reference);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});
