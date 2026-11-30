import { demoCredentials } from '../../demo/contracts';
import { invoice, taxCases } from '../data/invoices';
import { AccountingApi } from '../support/accounting-api';
import { expect, test } from '../support/fixtures';

for (const { name, input, taxCents, totalCents } of taxCases) {
  test(`calculates invoice totals for ${name}`, { tag: '@tax' }, async ({ api }) => {
    const draft = invoice(input);
    const response = await api.createInvoice(draft);

    expect(response.status()).toBe(201);
    expect(await response.json()).toMatchObject({
      reference: draft.reference,
      customer: draft.customer,
      taxCode: draft.taxCode,
      taxCents,
      totalCents,
      status: 'Open',
    });
  });
}

test('rejects a duplicate reference and preserves the original invoice', async ({ api }) => {
  const original = await api.seedInvoice(invoice());
  const duplicate = await api.createInvoice(invoice({
    reference: original.reference,
    customer: 'Different Customer',
  }));

  expect(duplicate.status()).toBe(409);
  expect(await duplicate.json()).toEqual({ error: `Invoice ${original.reference} already exists.` });
  const readBack = await api.invoice(original.reference);
  expect(readBack.status()).toBe(200);
  expect(await readBack.json()).toEqual(original);
});

test('rejects more than two currency decimals without creating an invoice', async ({ api }) => {
  const draft = invoice({ subtotal: '12.345' });
  const response = await api.createInvoice(draft);

  expect(response.status()).toBe(422);
  expect(await response.json()).toHaveProperty('error', 'Subtotal must be a positive USD amount with at most two decimal places.');
  expect((await api.invoice(draft.reference)).status()).toBe(404);
});

test('changes invoice status through payment and reconciliation', { tag: '@smoke' }, async ({ api }) => {
  const draft = await api.seedInvoice(invoice());

  await test.step('Reject reconciliation while the invoice is open', async () => {
    const response = await api.reconcile(draft.reference);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: 'Only paid invoices can move to reconciled.' });
  });

  await test.step('Record payment and accept a repeated request', async () => {
    const paid = await api.recordPayment(draft.reference);
    const repeated = await api.recordPayment(draft.reference);
    expect(paid.status()).toBe(200);
    expect(repeated.status()).toBe(200);
    expect(await paid.json()).toEqual({ ...draft, status: 'Paid' });
    expect(await repeated.json()).toEqual(await paid.json());
  });

  await test.step('Reconcile the payment and read back the final state', async () => {
    const matched = await api.reconcile(draft.reference);
    expect(matched.status()).toBe(200);
    expect(await matched.json()).toEqual({ ...draft, status: 'Reconciled' });
    const saved = await api.invoice(draft.reference);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});

test('keeps ledgers separate across two cookie jars', async ({ api, playwright, baseURL }) => {
  const original = await api.seedInvoice(invoice({ reference: 'SAME-REF' }));
  const otherRequest = await playwright.request.newContext({ baseURL });
  const other = new AccountingApi(otherRequest);
  try {
    expect((await other.signIn(demoCredentials)).status()).toBe(201);
    const list = await other.listInvoices();
    expect(list.status()).toBe(200);
    expect(await list.json()).toEqual({ invoices: [] });

    const independent = await other.seedInvoice(invoice({ reference: 'SAME-REF', customer: 'Separate Ledger' }));
    expect(independent.customer).toBe('Separate Ledger');
    expect(await (await api.invoice(original.reference)).json()).toEqual(original);
  } finally {
    await other.signOut();
    await otherRequest.dispose();
  }
});
