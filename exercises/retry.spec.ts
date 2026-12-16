/**
 * Practice retries, a fresh test session, and failure evidence. Run this with npm run
 * test:retry-demo.
 */

import { buildInvoiceData } from '../tests/data/invoice-data';
import { expect, test } from '../tests/fixtures';

test('Retry starts with an empty invoice table after an intentional first failure', async ({ signedInSession }, testInfo) => {
  const { workspace } = signedInSession;
  const invoiceData = buildInvoiceData({ reference: 'RETRY-001' });

  await test.step('Verify this attempt starts with an empty ledger', async () => {
    await workspace.open();
    await expect(workspace.invoiceTable.invoiceCount).toHaveText('0 invoices shown.');
  });

  await test.step('Create the same reference on each isolated attempt', async () => {
    await workspace.invoiceForm.fillInvoiceFields(invoiceData);
    await workspace.invoiceForm.saveButton.click();
    await expect(workspace.invoiceTable.getInvoiceRow(invoiceData.reference)).toBeVisible();
  });

  // Mutating data before the intentional failure proves that retry one receives a fresh session.
  expect(testInfo.retry, 'Attempt zero intentionally fails and retry one passes').toBe(1);
});
