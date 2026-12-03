/**
 * Practice retries, a fresh test session, and failure evidence. Run this with npm run
 * test:retry-demo.
 */

import { newInvoiceData } from '../tests/data/invoices';
import { expect, test } from '../tests/fixtures';

test('Retry starts with an empty invoice table after an intentional first failure', async ({ signedIn }, testInfo) => {
  const { workspace } = signedIn;
  const invoiceData = newInvoiceData({ reference: 'RETRY-001' });

  await test.step('Verify this attempt starts with an empty ledger', async () => {
    await workspace.open();
    await expect(workspace.invoiceTable.invoiceCount).toHaveText('0 invoices shown.');
  });

  await test.step('Create the same reference on each isolated attempt', async () => {
    await workspace.invoiceForm.fillInvoiceFields(invoiceData);
    await workspace.invoiceForm.saveButton.click();
    await expect(workspace.invoiceTable.invoiceRow(invoiceData.reference)).toBeVisible();
  });

  // Mutating data before the intentional failure proves that retry one receives a fresh session.
  expect(testInfo.retry, 'Attempt zero intentionally fails and retry one passes').toBe(1);
});
