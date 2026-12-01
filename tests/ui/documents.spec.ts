import { readFile } from 'node:fs/promises';
import { parse } from 'csv/sync';
import { csvFiles, invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test.describe('CSV import', () => {
  const existingReference = 'EXISTING-001';

  // Both import scenarios need a starting row so they can verify what the import changed.
  test.beforeEach(async ({ signedIn }) => {
    await signedIn.api.seedInvoice(invoiceDraft({ reference: existingReference }));
    await signedIn.workspace.open();
  });

  test('uploads invoices with quoted customer names and mixed tax codes', { tag: '@files' }, async ({ signedIn }) => {
    const { documents, ledger } = signedIn.workspace;

    await test.step('Choose the valid CSV and submit it', async () => {
      await documents.fileInput.setInputFiles(csvFiles.validImport);
      await documents.importButton.click();
      await expect(documents.message).toHaveText('Imported 2 invoices.');
    });

    await test.step('Verify both imported records and the original invoice in the ledger', async () => {
      await expect(ledger.summary).toHaveText('3 invoices shown.');
      await expect(ledger.row(existingReference)).toBeVisible();
      await expect(ledger.row('IMPORT-101')).toContainText('Maple, Inc.');
      await expect(ledger.row('IMPORT-101').getByRole('cell', { name: '$107.50', exact: true })).toBeVisible();
      await expect(ledger.row('IMPORT-102').getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
    });
  });

  test('shows an import error and keeps the prior ledger intact', { tag: '@files' }, async ({ signedIn }) => {
    const { documents, ledger } = signedIn.workspace;

    await test.step('Choose the CSV with an invalid subtotal and submit it', async () => {
      await documents.fileInput.setInputFiles(csvFiles.invalidImport);
      await documents.importButton.click();
      await expect(documents.error).toHaveText(/Subtotal must be a positive USD amount/);
    });

    await test.step('Verify the existing ledger survived and no partial batch was inserted', async () => {
      await expect(ledger.summary).toHaveText('1 invoice shown.');
      await expect(ledger.row(existingReference)).toBeVisible();
      await expect(ledger.row('IMPORT-201')).toHaveCount(0);
    });
  });
});

test('downloads an invoice CSV with the expected schema and values', { tag: '@files' }, async ({ page, signedIn }, testInfo) => {
  const { api, workspace } = signedIn;
  const draft = invoiceDraft({ customer: 'Maple, Inc.', subtotal: '100.00' });

  await test.step('Seed the invoice that will appear in the export', async () => {
    await api.seedInvoice(draft);
    await workspace.open();
  });

  const download = await test.step('Wait for a download while clicking the export link', async () => {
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
      reference: draft.reference,
      customer: 'Maple, Inc.',
      subtotalCents: '10000',
      taxCode: 'STANDARD',
      taxCents: '750',
      totalCents: '10750',
      status: 'Open',
    }]);
  });
});
