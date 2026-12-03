/**
 * Practice POST and GET with a table of tax examples. Check status, amount fields, and
 * follow-up reads after rejected requests.
 */

import { newInvoiceData, taxCases } from '../data/invoices';
import { expect, test } from '../fixtures';

// Playwright registers a separate test for each tax example in the table.
for (const { name, input, expected } of taxCases) {
  test(`POST invoice returns 201 and correct cents for ${name}`, { tag: '@tax' }, async ({ api }) => {
    const invoiceData = newInvoiceData(input);

    const response = await test.step('Create the invoice through the API', () => api.createInvoice(invoiceData));

    await test.step('Verify HTTP 201 and the independently calculated cents', async () => {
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

test('POST duplicate invoice returns 409 and GET returns the original invoice', async ({ api }) => {
  const original = await test.step('Save an invoice that already owns the reference', () => api.createTestInvoice(newInvoiceData()));

  const duplicate = newInvoiceData({
    reference: original.reference,
    customer: 'Different Customer',
  });

  await test.step('Submit a second invoice with the same reference and expect HTTP 409', async () => {
    const response = await api.createInvoice(duplicate);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: `Invoice ${original.reference} already exists.` });
  });

  await test.step('Read the original invoice to confirm it was preserved', async () => {
    const response = await api.getInvoice(original.reference);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(original);
  });
});

test('POST invoice with extra decimals returns 422 and GET returns 404', async ({ api }) => {
  const invoiceData = newInvoiceData({ subtotal: '12.345' });

  await test.step('Submit the invalid subtotal and verify the HTTP 422 response', async () => {
    const response = await api.createInvoice(invoiceData);
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({
      error: 'Subtotal must be a positive USD amount with at most two decimal places.',
    });
  });

  await test.step('Look up the rejected reference and expect HTTP 404', async () => {
    const response = await api.getInvoice(invoiceData.reference);
    expect(response.status()).toBe(404);
  });
});
