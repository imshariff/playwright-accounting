/**
 * Practice a CSV POST and export GET. Verify headers, parsed rows, and all-or-nothing
 * behavior for invalid or duplicate rows.
 */

import { readFile } from 'node:fs/promises';
import { parse } from 'csv/sync';
import { csvFiles, newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('POST CSV returns 201 and GET export returns the expected headers and rows', { tag: '@files' }, async ({ api }) => {
  await test.step('POST the CSV and verify the API accepted two records', async () => {
    const csv = await readFile(csvFiles.validImport, 'utf8');
    const imported = await api.importCsv(csv);
    expect(imported.status()).toBe(201);
    expect(await imported.json()).toEqual({ imported: 2 });
  });

  await test.step('GET the export and verify its headers and parsed records', async () => {
    const exported = await api.exportCsv();
    expect(exported.status()).toBe(200);
    expect(exported.headers()['content-type']).toContain('text/csv');
    expect(exported.headers()['content-disposition']).toBe('attachment; filename="invoices.csv"');

    const rows: unknown = parse(await exported.text(), { columns: true, skip_empty_lines: true });
    expect(rows).toEqual([
      {
        reference: 'IMPORT-101',
        customer: 'Maple, Inc.',
        subtotalCents: '10000',
        taxCode: 'STANDARD',
        taxCents: '750',
        totalCents: '10750',
        status: 'Open',
      },
      {
        reference: 'IMPORT-102',
        customer: 'Birch Consulting',
        subtotalCents: '5000',
        taxCode: 'ZERO',
        taxCents: '0',
        totalCents: '5000',
        status: 'Open',
      },
    ]);
  });
});

test('POST CSV with an invalid subtotal returns 422 and saves no rows', async ({ api }) => {
  await test.step('Submit the CSV with a malformed subtotal and expect HTTP 422', async () => {
    const csv = await readFile(csvFiles.invalidImport, 'utf8');
    const response = await api.importCsv(csv);
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({
      error: 'Subtotal must be a positive USD amount with at most two decimal places.',
    });
  });

  await test.step('List invoices to verify the ledger is still empty', async () => {
    const response = await api.listInvoices();
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ invoices: [] });
  });
});

test('POST CSV with a duplicate reference returns 409 and preserves the original invoice', async ({ api }) => {
  const original = await test.step('Create the reference that conflicts with the second CSV row', () =>
    api.createTestInvoice(newInvoiceData({ reference: 'IMPORT-102' })));

  await test.step('Submit the CSV and verify HTTP 409 identifies the conflict', async () => {
    const csv = await readFile(csvFiles.validImport, 'utf8');
    const response = await api.importCsv(csv);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: 'Invoice IMPORT-102 already exists.' });
  });

  await test.step('Verify the ledger contains only the original invoice', async () => {
    const response = await api.listInvoices();
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ invoices: [original] });
  });
});
