import { invoice } from '../data/invoices';
import { expect, test } from '../support/fixtures';

const interactions = [
  { name: 'drag and drop', method: 'matchByDrag' },
  { name: 'keyboard', method: 'matchWithKeyboard' },
] as const;

for (const { name, method } of interactions) {
  test(`matches a paid invoice using ${name}`, async ({ accounting }) => {
    const { api, workspace } = accounting;
    const saved = await api.seedInvoice(invoice());
    const payment = await api.recordPayment(saved.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();
    await expect(workspace.reconciliation.unmatchedPayment(saved.reference)).toBeVisible();

    await test.step(`Match the payment by ${name}`, async () => {
      await workspace.reconciliation[method](saved.reference);
    });

    await expect(workspace.reconciliation.feedback).toHaveText(`Matched payment for ${saved.reference}.`);
    await expect(workspace.reconciliation.matchedPayment(saved.reference)).toBeVisible();
    await expect(workspace.reconciliation.unmatchedPayment(saved.reference)).toHaveCount(0);
    await expect(workspace.ledger.count).toHaveText('0 invoices shown.');
    await workspace.ledger.settledFilter.check();
    await expect(workspace.ledger.row(saved.reference).getByRole('cell', { name: 'Reconciled', exact: true })).toBeVisible();
  });
}
