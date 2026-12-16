/**
 * Practice setInputFiles, a beforeEach setup hook, and the download event. Check import
 * errors and parse the exported CSV.
 */

import { readFile } from 'node:fs/promises';
import { parse } from 'csv/sync';
import { csvFiles, buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test.describe('CSV import', () => {
  const existingReference = 'EXISTING-001';

  // Both import scenarios need a starting row so they can verify what the import changed.
  test.beforeEach(async ({ signedInSession }) => {
    await signedInSession.api.seedInvoice(buildInvoiceData({ reference: existingReference }));
    await signedInSession.workspace.open();
  });

  test('Import two invoices and check tax and a customer name with a comma', { tag: '@files' }, async ({ signedInSession }) => {
    const { invoiceCsv, invoiceTable } = signedInSession.workspace;

    await test.step('Upload the valid file', async () => {
      await invoiceCsv.csvFileInput.setInputFiles(csvFiles.validCsv);
      await invoiceCsv.importButton.click();
      await expect(invoiceCsv.message).toHaveText('Imported 2 invoices.');
    });

    await test.step('Check both new invoices and the existing one', async () => {
      await expect(invoiceTable.invoiceCount).toHaveText('3 invoices shown.');
      await expect(invoiceTable.getInvoiceRow(existingReference)).toBeVisible();
      await expect(invoiceTable.getInvoiceRow('IMPORT-101')).toContainText('Maple, Inc.');
      await expect(invoiceTable.getInvoiceRow('IMPORT-101').getByRole('cell', { name: '$107.50', exact: true })).toBeVisible();
      await expect(invoiceTable.getInvoiceRow('IMPORT-102').getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
    });
  });

  test('Reject an invalid CSV and keep the existing invoice', { tag: '@files' }, async ({ signedInSession }) => {
    const { invoiceCsv, invoiceTable } = signedInSession.workspace;

    await test.step('Upload the file with an invalid subtotal', async () => {
      await invoiceCsv.csvFileInput.setInputFiles(csvFiles.invalidCsv);
      await invoiceCsv.importButton.click();
      await expect(invoiceCsv.error).toHaveText(/Subtotal must be a positive USD amount/);
    });

    await test.step('Check that no rows were added', async () => {
      await expect(invoiceTable.invoiceCount).toHaveText('1 invoice shown.');
      await expect(invoiceTable.getInvoiceRow(existingReference)).toBeVisible();
      await expect(invoiceTable.getInvoiceRow('IMPORT-201')).toHaveCount(0);
    });
  });
});

test('Download the invoice CSV and check its name and rows', { tag: '@files' }, async ({ page, signedInSession }, testInfo) => {
  const { api, workspace } = signedInSession;
  const invoiceData = buildInvoiceData({ customer: 'Maple, Inc.', subtotal: '100.00' });

  await test.step('Save an invoice for export', async () => {
    await api.seedInvoice(invoiceData);
    await workspace.open();
  });

  const download = await test.step('Listen for the download before clicking the link', async () => {
    // Register the file event before clicking the export link.
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      workspace.invoiceCsv.downloadCsvLink.click(),
    ]);
    return file;
  });

  await test.step('Save the CSV, attach it and check the row', async () => {
    expect(download.suggestedFilename()).toBe('invoices.csv');

    // Each test attempt has its own output folder, so parallel downloads cannot overwrite one another.
    const downloadPath = testInfo.outputPath('invoice-export.csv');
    await download.saveAs(downloadPath);
    expect(await download.failure()).toBeNull();
    await testInfo.attach('Exported invoice CSV', { path: downloadPath, contentType: 'text/csv' });

    const csv = await readFile(downloadPath, 'utf8');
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
