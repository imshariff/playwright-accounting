/**
 * Practice hover, a tooltip assertion, checkbox filters, and search on a table with open
 * and paid invoices.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('Tooltip, checkbox, and search show the correct rows in the invoice table', async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { invoiceTable } = workspace;
  const openInvoice = newInvoiceData({ customer: 'Lime Design' });
  const paidInvoice = newInvoiceData({ customer: 'Birch Audio' });

  await test.step('Create an open invoice and a paid invoice', async () => {
    await api.createTestInvoice(openInvoice);
    await api.createTestInvoice(paidInvoice);
    const payment = await api.recordPayment(paidInvoice.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();

    await expect(invoiceTable.invoiceCount).toHaveText('1 invoice shown.');
    await expect(invoiceTable.invoiceRow(openInvoice.reference)).toBeVisible();
    await expect(invoiceTable.invoiceRow(paidInvoice.reference)).toHaveCount(0);
  });

  await test.step('Hover to read the tooltip and check the box to show paid invoices', async () => {
    await invoiceTable.paidOrMatchedLabel.hover();
    await expect(invoiceTable.paidOrMatchedTooltip).toHaveText('Shows paid and reconciled invoices.');

    await invoiceTable.paidOrMatchedCheckbox.check();
    await expect(invoiceTable.invoiceCount).toHaveText('2 invoices shown.');
    await expect(invoiceTable.invoiceRow(paidInvoice.reference)).toBeVisible();
  });

  await test.step('Enter a customer search and clear it to restore both results', async () => {
    await invoiceTable.searchInput.fill('birch');
    await expect(invoiceTable.invoiceRow(paidInvoice.reference)).toBeVisible();
    await expect(invoiceTable.invoiceRow(openInvoice.reference)).toHaveCount(0);

    await invoiceTable.searchInput.clear();
    await expect(invoiceTable.invoiceCount).toHaveText('2 invoices shown.');
  });

  await test.step('Uncheck the box and verify the paid row is hidden', async () => {
    await invoiceTable.paidOrMatchedCheckbox.uncheck();
    await expect(invoiceTable.invoiceRow(paidInvoice.reference)).toHaveCount(0);
    await expect(invoiceTable.invoiceRow(openInvoice.reference)).toBeVisible();
  });
});
