import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test('searches by customer and controls whether settled invoices are visible', async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { ledger } = workspace;
  const open = invoiceDraft({ customer: 'Lime Design' });
  const paid = invoiceDraft({ customer: 'Birch Audio' });

  await test.step('Seed an open invoice and a paid invoice', async () => {
    await api.seedInvoice(open);
    await api.seedInvoice(paid);
    const payment = await api.recordPayment(paid.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();

    await expect(ledger.summary).toHaveText('1 invoice shown.');
    await expect(ledger.row(open.reference)).toBeVisible();
    await expect(ledger.row(paid.reference)).toHaveCount(0);
  });

  await test.step('Hover over the filter label and include settled invoices', async () => {
    await ledger.settledLabel.hover();
    await expect(ledger.filterHint).toHaveText('Shows paid and reconciled invoices.');

    await ledger.includeSettled.check();
    await expect(ledger.summary).toHaveText('2 invoices shown.');
    await expect(ledger.row(paid.reference)).toBeVisible();
  });

  await test.step('Enter a customer search and clear it to restore both results', async () => {
    await ledger.searchInput.fill('birch');
    await expect(ledger.row(paid.reference)).toBeVisible();
    await expect(ledger.row(open.reference)).toHaveCount(0);

    await ledger.searchInput.clear();
    await expect(ledger.summary).toHaveText('2 invoices shown.');
  });

  await test.step('Uncheck the settled filter and verify the paid invoice is hidden', async () => {
    await ledger.includeSettled.uncheck();
    await expect(ledger.row(paid.reference)).toHaveCount(0);
    await expect(ledger.row(open.reference)).toBeVisible();
  });
});
