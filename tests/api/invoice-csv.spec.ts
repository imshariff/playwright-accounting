/**
 * Practice a CSV POST and export GET. Verify headers, parsed rows, and all-or-nothing
 * behavior for invalid or duplicate rows.
 */

import { readFile } from 'node:fs/promises';
import { parse } from 'csv/sync';
import { csvFiles, buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Import two invoices and check the exported CSV', { tag: '@files' }, async ({ api }) => {
  await test.step('Import two rows and check HTTP 201', async () => {
    const csv = await readFile(csvFiles.validCsv, 'utf8');
    const imported = await api.importCsv(csv);
    expect(imported.status()).toBe(201);
    expect(await imported.json()).toEqual({ imported: 2 });
  });

  await test.step('Export the CSV and check headers and rows', async () => {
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

test('Reject an invalid subtotal with 422 and import no rows', async ({ api }) => {
  await test.step('Send an invalid subtotal and check HTTP 422', async () => {
    const csv = await readFile(csvFiles.invalidCsv, 'utf8');
    const response = await api.importCsv(csv);
    expect(response.status()).toBe(422);
    expect(await response.json()).toEqual({
      error: 'Subtotal must be a positive USD amount with at most two decimal places.',
    });
  });

  await test.step('Check the invoice list is empty', async () => {
    const response = await api.listInvoices();
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ invoices: [] });
  });
});

test('Reject a duplicate CSV reference with 409 and keep the original invoice', async ({ api }) => {
  const originalInvoice = await test.step('Save the reference used in the second row', () =>
    api.seedInvoice(buildInvoiceData({ reference: 'IMPORT-102' })));

  await test.step('Check HTTP 409 and the duplicate reference', async () => {
    const csv = await readFile(csvFiles.validCsv, 'utf8');
    const response = await api.importCsv(csv);
    expect(response.status()).toBe(409);
    expect(await response.json()).toEqual({ error: 'Invoice IMPORT-102 already exists.' });
  });

  await test.step('Check that only the first invoice remains', async () => {
    const response = await api.listInvoices();
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ invoices: [originalInvoice] });
  });
});
