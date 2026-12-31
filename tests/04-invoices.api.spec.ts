import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';

// 04 · api is a signed-in Playwright request client from fixtures.ts.
// Each row registers one test. We send dollars and check the reply in cents.
const taxCases = [
  { id: '04-01', subtotal: '125.00', taxCode: 'STANDARD', subtotalCents: 12500, taxCents: 938, totalCents: 13438 },
  { id: '04-02', subtotal: '0.20', taxCode: 'STANDARD', subtotalCents: 20, taxCents: 2, totalCents: 22 },
  { id: '04-03', subtotal: '0.06', taxCode: 'STANDARD', subtotalCents: 6, taxCents: 0, totalCents: 6 },
  { id: '04-04', subtotal: '75.00', taxCode: 'ZERO', subtotalCents: 7500, taxCents: 0, totalCents: 7500 },
];

for (const taxCase of taxCases) {
  test(`${taxCase.id} Check ${taxCase.taxCode} tax on USD ${taxCase.subtotal}`, { tag: '@tax' }, async ({ api }) => {
    // 1. Prepare one invoice using the current row.
    const invoice = {
      reference: 'INV-101',
      customer: 'River Books',
      subtotal: taxCase.subtotal,
      taxCode: taxCase.taxCode,
    };

    // 2. Send it once. This test checks the response itself.
    const response = await api.post('/api/invoices', { data: invoice });
    expect(response.status()).toBe(201);

    // 3. Compare with the expected cents above, independently of the app's calculation.
    const saved = await response.json();
    expect(saved).toMatchObject({
      reference: invoice.reference,
      customer: invoice.customer,
      taxCode: taxCase.taxCode,
      subtotalCents: taxCase.subtotalCents,
      taxCents: taxCase.taxCents,
      totalCents: taxCase.totalCents,
      status: 'Open',
    });
  });
}

test('04-05 Reject a duplicate reference and keep the first invoice', async ({ api }) => {
  // 1. Our setup helper saves the first invoice and checks 201.
  const original = await createInvoiceViaApi(api, {
    reference: 'INV-101', customer: 'River Books', subtotal: '125.00', taxCode: 'STANDARD',
  });

  // 2. Reuse the reference for another customer. Expect a conflict.
  const duplicate = { reference: 'INV-101', customer: 'City Books', subtotal: '125.00', taxCode: 'STANDARD' };
  const response = await api.post('/api/invoices', { data: duplicate });
  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ error: 'Invoice INV-101 already exists.' });

  // 3. Read it back to rule out an accidental overwrite.
  const saved = await api.get('/api/invoices/INV-101');
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toEqual(original);
});

test('04-06 Reject three decimal places and save nothing', async ({ api }) => {
  // 1. USD permits only two decimal places in this demo.
  const invoice = { reference: 'BAD-101', customer: 'River Books', subtotal: '12.345', taxCode: 'STANDARD' };
  const response = await api.post('/api/invoices', { data: invoice });
  expect(response.status()).toBe(422);
  expect(await response.json()).toEqual({
    error: 'Subtotal must be a positive USD amount with at most two decimal places.',
  });

  // 2. The rejected invoice must not exist.
  const missing = await api.get('/api/invoices/BAD-101');
  expect(missing.status()).toBe(404);
});
