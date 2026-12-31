import { test, expect } from './fixtures';

// 14 · Separate practice run. The first attempt deliberately fails.
test('14-01 Start the retry with an empty invoice list', async ({ invoicePage }, testInfo) => {
  // 1. Each attempt should start empty.
  await invoicePage.open();
  await expect(invoicePage.invoiceCount).toHaveText('0 invoices shown.');

  // 2. Save the same invoice on each attempt.
  await invoicePage.enterInvoice({
    reference: 'RETRY-101', customer: 'City Books', subtotal: '50.00', taxCode: 'STANDARD',
  });
  await invoicePage.saveInvoice();
  await expect(invoicePage.invoiceRow('RETRY-101')).toBeVisible();

  // 3. The first attempt fails on purpose. Inspect its trace after the retry.
  expect(testInfo.retry, 'Intentional failure for trace practice').toBe(1);
});
