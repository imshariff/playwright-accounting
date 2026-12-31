import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'csv/sync';
import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';
import { DocumentsSection } from './pages/DocumentsSection';

// 10 · DocumentsSection contains the upload and download actions.
test('10-01 Upload a CSV and check the imported invoices', async ({ page, invoicePage }) => {
  const documentsSection = new DocumentsSection(page);

  // 1. Open the workspace and upload the file from tests/data.
  await invoicePage.open();
  const file = join(__dirname, 'data', 'invoices.csv');
  await documentsSection.importInvoices(file);

  // 2. Check both imported rows, including a customer name with a comma.
  await expect(documentsSection.importMessage).toHaveText('Imported 2 invoices.');
  await expect(invoicePage.invoiceCount).toHaveText('2 invoices shown.');
  await expect(invoicePage.invoiceRow('IMPORT-101')).toContainText('Maple, Inc.');
  await expect(invoicePage.invoiceTotal('IMPORT-101')).toHaveText('$107.50');
  await expect(invoicePage.invoiceTax('IMPORT-102')).toHaveText('$0.00');
});

test('10-02 Download a CSV and check its contents', async ({ page, invoicePage }, testInfo) => {
  const documentsSection = new DocumentsSection(page);

  // 1. Prepare one invoice and open the workspace.
  await createInvoiceViaApi(page.request, {
    reference: 'EXPORT-101', customer: 'Maple, Inc.', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await invoicePage.open();

  // 2. Download and save to a file unique to this test.
  const download = await documentsSection.downloadInvoices();
  expect(download.suggestedFilename()).toBe('invoices.csv');
  const file = testInfo.outputPath('invoices.csv');
  await download.saveAs(file);
  await testInfo.attach('Invoice CSV', { path: file, contentType: 'text/csv' });

  // 3. Read using Node.js and parse with the csv library.
  const text = await readFile(file, 'utf8');
  const rows = parse(text, { columns: true, skip_empty_lines: true });
  expect(rows).toEqual([{
    reference: 'EXPORT-101', customer: 'Maple, Inc.', subtotalCents: '10000',
    taxCode: 'STANDARD', taxCents: '750', totalCents: '10750', status: 'Open',
  }]);
});
