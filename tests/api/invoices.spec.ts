/**
 * Practice POST and GET with a table of tax examples. Check status, amount fields, and
 * follow-up reads after rejected requests.
 */

import { buildInvoiceData, taxCases } from '../data/invoice-data';
import { expect, test } from '../fixtures';

// Playwright registers a separate test for each tax example in the table.
for (const taxCase of taxCases) {
  const name = taxCase.name;
  const input = taxCase.input;
  const expected = taxCase.expected;

  test(`Create an invoice through the API and verify tax for ${name}`, { tag: '@tax' }, async ({ api }) => {
    const invoiceData = buildInvoiceData(input);

    const response = await test.step('Create the invoice', () => api.createInvoice(invoiceData));

    await test.step('Check HTTP 201 and amounts in cents', async () => {
      expect(response.status()).toBe(201);
      expect(await response.json()).toMatchObject({
        reference: invoiceData.reference,
        customer: invoiceData.customer,
        taxCode: invoiceData.taxCode,
        status: 'Open',
        ...expected,
      });
    });
  });
}

test('Reject a duplicate invoice with 409 and keep the original', async ({ api }) => {
  const originalInvoice = await test.step('Save the first invoice', () => api.seedInvoice(buildInvoiceData()));

  const duplicate = buildInvoiceData({
    reference: originalInvoice.reference,
    customer: 'Different Customer',
  });

  await test.step('Send the same reference and check HTTP 409', async () => {
    const response = await api.createInvoice(duplicate);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: `Invoice ${originalInvoice.reference} already exists.` });
  });

  await test.step('Read back the first invoice', async () => {
    const response = await api.getInvoice(originalInvoice.reference);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(originalInvoice);
  });
});

test('Reject an invoice with extra decimal places and check it was not saved', async ({ api }) => {
  const invoiceData = buildInvoiceData({ subtotal: '12.345' });

  await test.step('Send an invalid subtotal and check HTTP 422', async () => {
    const response = await api.createInvoice(invoiceData);
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({
      error: 'Subtotal must be a positive USD amount with at most two decimal places.',
    });
  });

  await test.step('Look up the rejected invoice and check HTTP 404', async () => {
    const response = await api.getInvoice(invoiceData.reference);
    expect(response.status()).toBe(404);
  });
});
