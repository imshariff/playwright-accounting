/**
 * Practice frameLocator, Enter submission, and role locators inside open Shadow DOM. Check
 * the selected value and expanded state.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Choose zero tax in the iframe and save with Enter', {
  tag: '@tax',
}, async ({ signedInSession }) => {
  const { workspace } = signedInSession;
  const { invoiceForm, invoiceTable } = workspace;
  const invoiceData = buildInvoiceData({ taxCode: 'ZERO', subtotal: '80.00' });

  await test.step('Fill the invoice on the main page', async () => {
    await workspace.open();
    await invoiceForm.fillInvoiceFields(invoiceData);
  });

  await test.step('Choose zero tax in the iframe and check the form', async () => {
    await invoiceForm.selectTaxRateInFrame(invoiceData.taxCode);
    await expect(invoiceForm.taxCode).toHaveValue('ZERO');
    await expect(invoiceForm.taxRateMessage).toHaveText('Applied ZERO tax code.');
  });

  await test.step('Press Enter and check the saved tax', async () => {
    await invoiceForm.subtotal.press('Enter');
    await expect(invoiceForm.message).toHaveText(`Created invoice ${invoiceData.reference}.`);
    await expect(invoiceTable.getInvoiceRow(invoiceData.reference).getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
  });
});

test('Expand and collapse the tax calculation policy', { tag: '@tax' }, async ({ signedInSession }) => {
  const { workspace } = signedInSession;
  const { policyButton, policyText } = workspace.tax;

  await test.step('Check the policy starts closed', async () => {
    await workspace.open();
    await expect(policyButton).toHaveAttribute('aria-expanded', 'false');
    await expect(policyText).toBeHidden();
  });

  await test.step('Open the policy and read it', async () => {
    await policyButton.click();
    await expect(policyButton).toHaveAttribute('aria-expanded', 'true');
    await expect(policyText).toBeVisible();
  });

  await test.step('Close the policy again', async () => {
    await policyButton.click();
    await expect(policyButton).toHaveAttribute('aria-expanded', 'false');
    await expect(policyText).toBeHidden();
  });
});
