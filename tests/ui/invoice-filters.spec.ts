/**
 * Practice hover, a tooltip assertion, checkbox filters, and search on a table with open
 * and paid invoices.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Filter and search open and paid invoices', async ({ signedInSession }) => {
  const { api, workspace } = signedInSession;
  const { invoiceTable } = workspace;
  const openInvoice = buildInvoiceData({ customer: 'Lime Design' });
  const paidInvoice = buildInvoiceData({ customer: 'Birch Audio' });

  await test.step('Save two invoices and pay one', async () => {
    await api.seedInvoice(openInvoice);
    await api.seedInvoice(paidInvoice);
    const payment = await api.recordPayment(paidInvoice.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();

    await expect(invoiceTable.invoiceCount).toHaveText('1 invoice shown.');
    await expect(invoiceTable.getInvoiceRow(openInvoice.reference)).toBeVisible();
    await expect(invoiceTable.getInvoiceRow(paidInvoice.reference)).toHaveCount(0);
  });

  await test.step('Read the tooltip and show paid invoices', async () => {
    await invoiceTable.includeSettledLabel.hover();
    await expect(invoiceTable.includeSettledTooltip).toHaveText('Shows paid and reconciled invoices.');

    await invoiceTable.includeSettledCheckbox.check();
    await expect(invoiceTable.invoiceCount).toHaveText('2 invoices shown.');
    await expect(invoiceTable.getInvoiceRow(paidInvoice.reference)).toBeVisible();
  });

  await test.step('Search by customer, then clear the search', async () => {
    await invoiceTable.searchInput.fill('birch');
    await expect(invoiceTable.getInvoiceRow(paidInvoice.reference)).toBeVisible();
    await expect(invoiceTable.getInvoiceRow(openInvoice.reference)).toHaveCount(0);

    await invoiceTable.searchInput.clear();
    await expect(invoiceTable.invoiceCount).toHaveText('2 invoices shown.');
  });

  await test.step('Hide paid invoices again', async () => {
    await invoiceTable.includeSettledCheckbox.uncheck();
    await expect(invoiceTable.getInvoiceRow(paidInvoice.reference)).toHaveCount(0);
    await expect(invoiceTable.getInvoiceRow(openInvoice.reference)).toBeVisible();
  });
});
