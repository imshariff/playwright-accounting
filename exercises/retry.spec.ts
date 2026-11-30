import { invoice } from '../tests/data/invoices';
import { expect, test } from '../tests/support/fixtures';

test('retries in a fresh worker with an empty ledger and records failure evidence', async ({ accounting }, testInfo) => {
  const { workspace } = accounting;
  await workspace.open();
  await expect(workspace.ledger.count).toHaveText('0 invoices shown.');

  const draft = invoice({ reference: 'RETRY-001' });
  await workspace.invoices.create(draft);
  await expect(workspace.ledger.row(draft.reference)).toBeVisible();

  expect(testInfo.retry, 'This drill intentionally fails attempt zero and passes on retry one').toBe(1);
});
