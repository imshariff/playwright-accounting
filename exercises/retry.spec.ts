import { invoiceDraft } from '../tests/data/invoices';
import { expect, test } from '../tests/fixtures';

test('retries in a fresh worker with an empty ledger and records failure evidence', async ({ signedIn }, testInfo) => {
  const { workspace } = signedIn;
  const draft = invoiceDraft({ reference: 'RETRY-001' });

  await test.step('Verify this attempt starts with an empty ledger', async () => {
    await workspace.open();
    await expect(workspace.ledger.summary).toHaveText('0 invoices shown.');
  });

  await test.step('Create the same reference on each isolated attempt', async () => {
    await workspace.invoiceForm.fillDetails(draft);
    await workspace.invoiceForm.saveButton.click();
    await expect(workspace.ledger.row(draft.reference)).toBeVisible();
  });

  // Mutating data before the intentional failure proves that retry one receives a fresh session.
  expect(testInfo.retry, 'Attempt zero intentionally fails and retry one passes').toBe(1);
});
