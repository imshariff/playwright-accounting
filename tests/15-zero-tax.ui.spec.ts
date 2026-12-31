import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';

// 15 · Sample interview answer. Try the task in StartHere.md yourself.
test('15-01 Check zero tax on the correct invoice', { tag: '@practice' }, async ({ page, invoicePage }) => {
  // 1. Create two invoices. The first customer happens to match the second reference.
  await createInvoiceViaApi(page.request, {
    reference: 'INV-101', customer: 'ZERO-101', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoiceViaApi(page.request, {
    reference: 'ZERO-101', customer: 'River Books', subtotal: '80.00', taxCode: 'ZERO',
  });

  // 2. Find the correct row by its unique invoice reference.
  await invoicePage.open();
  await expect(invoicePage.invoiceRow('ZERO-101')).toHaveCount(1);

  // 3. Check the correct customer, zero tax, total and status.
  await expect(invoicePage.invoiceRow('ZERO-101')).toContainText('River Books');
  await expect(invoicePage.invoiceTax('ZERO-101')).toHaveText('$0.00');
  await expect(invoicePage.invoiceTotal('ZERO-101')).toHaveText('$80.00');
  await expect(invoicePage.invoiceStatus('ZERO-101')).toHaveText('Open');
});
