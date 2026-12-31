import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';

// 05 · invoicePage comes from fixtures.ts. It is the same class used in lesson 02.
test('05-01 Correct a duplicate invoice reference', { tag: '@smoke' }, async ({ page, invoicePage }) => {
  // 1. Prepare one invoice using the API. The fixture has already signed in.
  await createInvoiceViaApi(page.request, {
    reference: 'INV-101', customer: 'River Books', subtotal: '125.00', taxCode: 'STANDARD',
  });
  await invoicePage.open();

  // 2. Try saving a different invoice with the same reference.
  await invoicePage.enterInvoice({
    reference: 'INV-101', customer: 'City Books', subtotal: '50.00', taxCode: 'ZERO',
  });
  await invoicePage.saveInvoice();
  await expect(invoicePage.error).toHaveText('Invoice INV-101 already exists.');
  await expect(invoicePage.customer).toHaveValue('City Books');

  // 3. Correct only the reference. Check the POST response and the saved row.
  await invoicePage.changeReference('INV-102');
  const response = await invoicePage.saveAndGetResponse();
  expect(response.status()).toBe(201);
  await expect(invoicePage.invoiceRow('INV-102')).toContainText('City Books');
  await expect(invoicePage.invoiceRow('INV-101')).toContainText('River Books');
});

test('05-02 Search invoices by customer', async ({ page, invoicePage }) => {
  // 1. Prepare two invoices so the search must filter one out.
  await createInvoiceViaApi(page.request, {
    reference: 'INV-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoiceViaApi(page.request, {
    reference: 'INV-102', customer: 'Birch Audio', subtotal: '50.00', taxCode: 'ZERO',
  });
  await invoicePage.open();
  await expect(invoicePage.invoiceCount).toHaveText('2 invoices shown.');

  // 2. Search. Only Birch should remain.
  await invoicePage.searchInvoices('birch');
  await expect(invoicePage.invoiceRow('INV-102')).toBeVisible();
  await expect(invoicePage.invoiceRow('INV-101')).toHaveCount(0);

  // 3. Clear the search. Both invoices must return.
  await invoicePage.searchInvoices('');
  await expect(invoicePage.invoiceCount).toHaveText('2 invoices shown.');
});
