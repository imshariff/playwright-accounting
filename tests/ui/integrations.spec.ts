import { invoice } from '../data/invoices';
import { expect, test } from '../support/fixtures';

test('chooses a zero-rated code from an iframe and submits the invoice with Enter', { tag: '@tax' }, async ({ accounting }) => {
  const { workspace } = accounting;
  const draft = invoice({ taxCode: 'ZERO', subtotal: '80.00' });

  await workspace.open();
  await workspace.invoices.enterDetails(draft);
  await workspace.invoices.chooseRateInFrame(draft.taxCode);

  await expect(workspace.invoices.taxCode).toHaveValue('ZERO');
  await expect(workspace.invoices.appliedRate).toHaveText('Applied ZERO tax code.');

  await workspace.invoices.submitWithEnter();
  await expect(workspace.invoices.feedback).toHaveText(`Created invoice ${draft.reference}.`);
  await expect(workspace.ledger.row(draft.reference).getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
});

test('reads and toggles the calculation policy inside an open shadow root', { tag: '@tax' }, async ({ accounting }) => {
  const { workspace } = accounting;
  await workspace.open();

  const { policyButton, policyText } = workspace.tax;
  await expect(policyButton).toHaveAttribute('aria-expanded', 'false');
  await expect(policyText).toBeHidden();

  await policyButton.click();
  await expect(policyButton).toHaveAttribute('aria-expanded', 'true');
  await expect(policyText).toBeVisible();

  await policyButton.click();
  await expect(policyText).toBeHidden();
});
