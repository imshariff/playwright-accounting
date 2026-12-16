import { test, expect } from './fixtures';

// 14 · Run only with npm run test:retry-demo. This lesson deliberately fails once.
test('14-01 Start the retry with an empty invoice list', async ({ invoices, page }, testInfo) => {
  // 1. The first attempt and the retry should both start empty.
  await invoices.open();
  await expect(page.getByText('0 invoices shown.')).toBeVisible();

  // 2. Save the same reference on both attempts.
  await invoices.fillInvoice({ reference: 'RETRY-101', customer: 'City Books', subtotal: '50.00' });
  await invoices.saveButton.click();
  await expect(invoices.getRow('RETRY-101')).toBeVisible();

  // 3. Attempt zero fails here. Retry one passes only after saving the invoice again.
  expect(testInfo.retry, 'Intentional failure for trace practice').toBe(1);
});
