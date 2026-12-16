import type { InvoiceInput } from '../demo/contracts';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'csv/sync';
import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';

// 10 · Both uploads must leave this existing invoice intact.
const existing: InvoiceInput = {
  reference: 'OLD-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
};

test('10-01 Upload two invoices and keep the existing one', { tag: '@files' }, async ({ page, invoices }) => {
  // 1. Start with one saved invoice.
  await createInvoice(page.request, existing);
  await invoices.open();

  // 2. Choose the file and submit it.
  const file = join(__dirname, 'data', 'invoices.csv');
  await page.getByLabel('Invoice CSV').setInputFiles(file);
  await page.getByRole('button', { name: 'Import invoices' }).click();
  await expect(page.getByText('Imported 2 invoices.')).toBeVisible();

  // 3. A comma inside a quoted name must stay in the customer column.
  await expect(page.getByText('3 invoices shown.')).toBeVisible();
  await expect(invoices.getRow('OLD-101')).toBeVisible();
  const firstRow = invoices.getRow('IMPORT-101');
  await expect(firstRow.getByRole('cell', { name: 'Maple, Inc.', exact: true })).toBeVisible();
  await expect(firstRow.getByRole('cell', { name: '$107.50', exact: true })).toBeVisible();
  const secondRow = invoices.getRow('IMPORT-102');
  await expect(secondRow.getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
});

test('10-02 Reject the whole file when the second amount is invalid', { tag: '@files' }, async ({ page, invoices }) => {
  // 1. Keep the same starting point as the successful import.
  await createInvoice(page.request, existing);
  await invoices.open();

  // 2. The second row contains 10.123 instead of a valid dollar amount.
  const file = join(__dirname, 'data', 'invalid-invoices.csv');
  await page.getByLabel('Invoice CSV').setInputFiles(file);
  await page.getByRole('button', { name: 'Import invoices' }).click();
  const files = page.getByRole('region', { name: 'CSV documents' });
  await expect(files.getByRole('alert')).toHaveText(/Subtotal must be a positive USD amount/);

  // 3. Even the valid first row must be absent.
  await expect(page.getByText('1 invoice shown.')).toBeVisible();
  await expect(invoices.getRow('OLD-101')).toBeVisible();
  await expect(invoices.getRow('IMPORT-201')).toHaveCount(0);
});

test('10-03 Download the CSV and check its contents', { tag: '@files' }, async ({ page, invoices }, testInfo) => {
  // 1. Use a name containing a comma to test CSV quoting.
  await createInvoice(page.request, {
    reference: 'EXPORT-101', customer: 'Maple, Inc.', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await invoices.open();

  // 2. Listen before clicking. Each attempt gets its own output file.
  const downloadStarted = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download invoice CSV' }).click();
  const download = await downloadStarted;
  expect(download.suggestedFilename()).toBe('invoices.csv');
  const file = testInfo.outputPath('invoices.csv');
  await download.saveAs(file);
  expect(await download.failure()).toBeNull();
  await testInfo.attach('Invoice CSV', { path: file, contentType: 'text/csv' });

  // 3. Node reads the file. The csv library understands quoted commas.
  const text = await readFile(file, 'utf8');
  const rows = parse(text, { columns: true, skip_empty_lines: true });
  expect(rows).toEqual([{
    reference: 'EXPORT-101', customer: 'Maple, Inc.', subtotalCents: '10000',
    taxCode: 'STANDARD', taxCents: '750', totalCents: '10750', status: 'Open',
  }]);
});
