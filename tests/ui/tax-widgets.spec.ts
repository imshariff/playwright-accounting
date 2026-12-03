/**
 * Practice frameLocator, Enter submission, and role locators inside open Shadow DOM. Check
 * the selected value and expanded state.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('iframe rate selection and Enter save an invoice with zero tax', {
  tag: '@tax',
}, async ({ signedIn }) => {
  const { workspace } = signedIn;
  const { invoiceForm, invoiceTable } = workspace;
  const invoiceData = newInvoiceData({ taxCode: 'ZERO', subtotal: '80.00' });

  await test.step('Fill the invoice fields on the parent page', async () => {
    await workspace.open();
    await invoiceForm.fillInvoiceFields(invoiceData);
  });

  await test.step('Choose a rate inside the iframe and verify it on the parent form', async () => {
    await invoiceForm.chooseTaxRateInFrame(invoiceData.taxCode);
    await expect(invoiceForm.taxCode).toHaveValue('ZERO');
    await expect(invoiceForm.rateAppliedMessage).toHaveText('Applied ZERO tax code.');
  });

  await test.step('Press Enter in Subtotal and check that the invoice has zero tax', async () => {
    await invoiceForm.subtotal.press('Enter');
    await expect(invoiceForm.message).toHaveText(`Created invoice ${invoiceData.reference}.`);
    await expect(invoiceTable.invoiceRow(invoiceData.reference).getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
  });
});

test('Shadow DOM button toggles policy text and aria-expanded', { tag: '@tax' }, async ({ signedIn }) => {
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
