import { readFile } from 'node:fs/promises';
import { parse } from 'csv/sync';
import { csvFiles, invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test('imports a valid batch and exports its saved rows as CSV', { tag: '@files' }, async ({ api }) => {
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

test('rejects the whole batch when a later CSV row has an invalid subtotal', async ({ api }) => {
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

test('rejects a CSV containing a reference already in the ledger', async ({ api }) => {
  const original = await test.step('Seed the reference that conflicts with the second CSV row', () =>
    api.seedInvoice(invoiceDraft({ reference: 'IMPORT-102' })));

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
