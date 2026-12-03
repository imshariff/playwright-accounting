/**
 * Practice setInputFiles, a beforeEach setup hook, and the download event. Check import
 * errors and parse the exported CSV.
 */

import { readFile } from 'node:fs/promises';
import { parse } from 'csv/sync';
import { csvFiles, newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test.describe('CSV import', () => {
  const existingReference = 'EXISTING-001';

  // Both import scenarios need a starting row so they can verify what the import changed.
  test.beforeEach(async ({ signedIn }) => {
    await signedIn.api.createTestInvoice(newInvoiceData({ reference: existingReference }));
    await signedIn.workspace.open();
  });

  test('File upload with setInputFiles adds invoice rows with the expected tax and quoted name', { tag: '@files' }, async ({ signedIn }) => {
    const { documents, invoiceTable } = signedIn.workspace;

    await test.step('Choose the valid CSV and submit it', async () => {
      await documents.fileInput.setInputFiles(csvFiles.validImport);
      await documents.importButton.click();
      await expect(documents.message).toHaveText('Imported 2 invoices.');
    });

    await test.step('Verify both imported records and the original invoice in the ledger', async () => {
      await expect(invoiceTable.invoiceCount).toHaveText('3 invoices shown.');
      await expect(invoiceTable.invoiceRow(existingReference)).toBeVisible();
      await expect(invoiceTable.invoiceRow('IMPORT-101')).toContainText('Maple, Inc.');
      await expect(invoiceTable.invoiceRow('IMPORT-101').getByRole('cell', { name: '$107.50', exact: true })).toBeVisible();
      await expect(invoiceTable.invoiceRow('IMPORT-102').getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
    });
  });

  test('Invalid CSV upload shows an alert and keeps the original invoice row', { tag: '@files' }, async ({ signedIn }) => {
    const { documents, invoiceTable } = signedIn.workspace;

    await test.step('Choose the CSV with an invalid subtotal and submit it', async () => {
      await documents.fileInput.setInputFiles(csvFiles.invalidImport);
      await documents.importButton.click();
      await expect(documents.error).toHaveText(/Subtotal must be a positive USD amount/);
    });

    await test.step('Verify the existing ledger survived and no partial batch was inserted', async () => {
      await expect(invoiceTable.invoiceCount).toHaveText('1 invoice shown.');
      await expect(invoiceTable.invoiceRow(existingReference)).toBeVisible();
      await expect(invoiceTable.invoiceRow('IMPORT-201')).toHaveCount(0);
    });
  });
});

test('Download event saves the invoice CSV with the expected file name and rows', { tag: '@files' }, async ({ page, signedIn }, testInfo) => {
  const { api, workspace } = signedIn;
  const invoiceData = newInvoiceData({ customer: 'Maple, Inc.', subtotal: '100.00' });

  await test.step('Create the invoice that will appear in the export', async () => {
    await api.createTestInvoice(invoiceData);
    await workspace.open();
  });

  const download = await test.step('Wait for a download while clicking the export link', async () => {
    // Register the file event before clicking the export link.
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      workspace.documents.downloadLink.click(),
    ]);
    return file;
  });

  await test.step('Save, attach, and verify the downloaded CSV', async () => {
    expect(download.suggestedFilename()).toBe('invoices.csv');

    // Each test attempt has its own output folder, so parallel downloads cannot overwrite one another.
    const destination = testInfo.outputPath('invoice-export.csv');
    await download.saveAs(destination);
    expect(await download.failure()).toBeNull();
    await testInfo.attach('Exported invoice CSV', { path: destination, contentType: 'text/csv' });

    const csv = await readFile(destination, 'utf8');
    const rows: unknown = parse(csv, { columns: true, skip_empty_lines: true });
    expect(rows).toEqual([{
      reference: invoiceData.reference,
      customer: 'Maple, Inc.',
      subtotalCents: '10000',
      taxCode: 'STANDARD',
      taxCents: '750',
      totalCents: '10750',
      status: 'Open',
    }]);
  });
});
