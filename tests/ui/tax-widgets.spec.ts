import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test('chooses a zero-rated code from an iframe and submits the invoice with Enter', {
  tag: '@tax',
}, async ({ signedIn }) => {
  const { workspace } = signedIn;
  const { invoiceForm, ledger } = workspace;
  const draft = invoiceDraft({ taxCode: 'ZERO', subtotal: '80.00' });

  await test.step('Fill the invoice fields on the parent page', async () => {
    await workspace.open();
    await invoiceForm.fillDetails(draft);
  });

  await test.step('Choose a rate inside the iframe and verify it on the parent form', async () => {
    await invoiceForm.chooseRateInFrame(draft.taxCode);
    await expect(invoiceForm.taxCode).toHaveValue('ZERO');
    await expect(invoiceForm.appliedRate).toHaveText('Applied ZERO tax code.');
  });

  await test.step('Press Enter in Subtotal and check that the invoice has zero tax', async () => {
    await invoiceForm.subtotal.press('Enter');
    await expect(invoiceForm.message).toHaveText(`Created invoice ${draft.reference}.`);
    await expect(ledger.row(draft.reference).getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
  });
});

test('opens and closes the calculation policy inside an open shadow root', { tag: '@tax' }, async ({ signedIn }) => {
  const { workspace } = signedIn;
  const { policyButton, policyText } = workspace.tax;

  await test.step('Open the workspace and check that the policy starts collapsed', async () => {
    await workspace.open();
    await expect(policyButton).toHaveAttribute('aria-expanded', 'false');
    await expect(policyText).toBeHidden();
  });

  await test.step('Click the shadow DOM button and verify the policy is visible', async () => {
    await policyButton.click();
    await expect(policyButton).toHaveAttribute('aria-expanded', 'true');
    await expect(policyText).toBeVisible();
  });

  await test.step('Click again and verify the policy collapses', async () => {
    await policyButton.click();
    await expect(policyButton).toHaveAttribute('aria-expanded', 'false');
    await expect(policyText).toBeHidden();
  });
});
