import { invoiceDraft, taxCases } from '../data/invoices';
import { expect, test } from '../fixtures';

// Playwright registers a separate test for each tax example in the table.
for (const { name, input, expected } of taxCases) {
  test(`calculates invoice totals for ${name}`, { tag: '@tax' }, async ({ api }) => {
    const draft = invoiceDraft(input);

    const response = await test.step('Create the invoice through the API', () => api.createInvoice(draft));

    await test.step('Verify HTTP 201 and the independently calculated cents', async () => {
      expect(response.status()).toBe(201);
      expect(await response.json()).toMatchObject({
        reference: draft.reference,
        customer: draft.customer,
        taxCode: draft.taxCode,
        status: 'Open',
        ...expected,
      });
    });
  });
}

test('rejects a duplicate reference and preserves the original invoice', async ({ api }) => {
  const original = await test.step('Save an invoice that already owns the reference', () => api.seedInvoice(invoiceDraft()));

  const duplicate = invoiceDraft({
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

test('rejects more than two currency decimals without creating an invoice', async ({ api }) => {
  const draft = invoiceDraft({ subtotal: '12.345' });

  await test.step('Submit the invalid subtotal and verify the HTTP 422 response', async () => {
    const response = await api.createInvoice(draft);
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({
      error: 'Subtotal must be a positive USD amount with at most two decimal places.',
    });
  });

  await test.step('Look up the rejected reference and expect HTTP 404', async () => {
    const response = await api.getInvoice(draft.reference);
    expect(response.status()).toBe(404);
  });
});
