import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';

// 07 · Reconciliation means matching a payment to an invoice.
test('07-01 Record and match a payment', async ({ page, invoicePage }) => {
  // 1. Prepare one open invoice.
  await createInvoiceViaApi(page.request, {
    reference: 'PAY-101', customer: 'City Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await invoicePage.open();
  await expect(invoicePage.invoiceStatus('PAY-101')).toHaveText('Open');

  // 2. Record payment and accept the confirmation. Paid rows are hidden by default.
  await invoicePage.recordPayment('PAY-101');
  await expect(invoicePage.invoiceRow('PAY-101')).toHaveCount(0);
  await invoicePage.showPaidInvoices();
  await expect(invoicePage.invoiceStatus('PAY-101')).toHaveText('Paid');

  // 3. Match it by dragging the card. Check that the new status survives reopening.
  await invoicePage.matchPayment('PAY-101');
  await expect(invoicePage.matchedPayment('PAY-101')).toBeVisible();
  await invoicePage.open();
  await invoicePage.showPaidInvoices();
  await expect(invoicePage.invoiceStatus('PAY-101')).toHaveText('Reconciled');
});
