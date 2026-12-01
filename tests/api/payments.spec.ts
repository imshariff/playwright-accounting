import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test('changes invoice status through payment and reconciliation', { tag: '@smoke' }, async ({ api }) => {
  const invoice = await test.step('Create the open invoice', () => api.seedInvoice(invoiceDraft()));

  await test.step('Reject reconciliation until the invoice is paid', async () => {
    const response = await api.reconcile(invoice.reference);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: 'Only paid invoices can move to reconciled.' });
  });

  await test.step('Record payment and repeat the same PUT to verify idempotence', async () => {
    const paid = await api.recordPayment(invoice.reference);
    expect(paid.status()).toBe(200);
    expect(await paid.json()).toEqual({ ...invoice, status: 'Paid' });

    const repeated = await api.recordPayment(invoice.reference);
    expect(repeated.status()).toBe(200);
    expect(await repeated.json()).toEqual({ ...invoice, status: 'Paid' });
  });

  await test.step('Reconcile the paid invoice and read back the saved status', async () => {
    const matched = await api.reconcile(invoice.reference);
    expect(matched.status()).toBe(200);
    expect(await matched.json()).toEqual({ ...invoice, status: 'Reconciled' });

    const saved = await api.getInvoice(invoice.reference);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});
