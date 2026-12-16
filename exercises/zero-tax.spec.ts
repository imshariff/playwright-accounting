import { buildInvoiceData } from '../tests/data/invoice-data';
import { expect, test } from '../tests/fixtures';

// Lesson 15 sample answer. Try the task in START-HERE.md before reading this file.
test('Save an invoice through the API and check zero tax in the browser', async ({ signedInSession }) => {
  const { api, workspace } = signedInSession;
  const invoice = buildInvoiceData({
    reference: 'ZERO-101',
    customer: 'River Books',
    subtotal: '80.00',
    taxCode: 'ZERO',
  });

  // The other customer has the same name as our reference. A search across all cells would match both.
  await api.seedInvoice(buildInvoiceData({ reference: 'OTHER-101', customer: invoice.reference }));
  await api.seedInvoice(invoice);
  await workspace.open();

  await expect(workspace.invoiceTable.invoiceCount).toHaveText('2 invoices shown.');
  const row = workspace.invoiceTable.getInvoiceRow(invoice.reference);
  await expect(row).toHaveCount(1);
  await expect(row.getByRole('cell')).toHaveText([
    invoice.reference, invoice.customer, '$80.00', '$0.00', '$80.00', 'Open', /Preview.*Record payment/,
  ]);
});
