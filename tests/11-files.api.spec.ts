import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'csv/sync';
import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';

// 11 · Send plain CSV text. All three requests use the same content type.
const headers = { 'Content-Type': 'text/csv' };
const validFile = join(__dirname, 'data', 'invoices.csv');
const invalidFile = join(__dirname, 'data', 'invalid-invoices.csv');

test('11-01 Import two invoices and check the exported CSV', { tag: '@files' }, async ({ api }) => {
  // 1. Send the same file as in 10-01.
  const csv = await readFile(validFile, 'utf8');
  const upload = await api.post('/api/imports', { headers, data: csv });
  expect(upload.status()).toBe(201);
  expect(await upload.json()).toEqual({ imported: 2 });

  // 2. Check the file type and name before reading it.
  const download = await api.get('/api/exports/invoices.csv');
  expect(download.status()).toBe(200);
  expect(download.headers()['content-type']).toContain('text/csv');
  expect(download.headers()['content-disposition']).toBe('attachment; filename="invoices.csv"');

  // 3. CSV amounts are text in cents. Verify both rows.
  const text = await download.text();
  const rows = parse(text, { columns: true, skip_empty_lines: true });
  expect(rows).toEqual([
    {
      reference: 'IMPORT-101', customer: 'Maple, Inc.', subtotalCents: '10000',
      taxCode: 'STANDARD', taxCents: '750', totalCents: '10750', status: 'Open',
    },
    {
      reference: 'IMPORT-102', customer: 'Birch Consulting', subtotalCents: '5000',
      taxCode: 'ZERO', taxCents: '0', totalCents: '5000', status: 'Open',
    },
  ]);
});

test('11-02 Reject invalid amounts and import no rows', async ({ api }) => {
  // 1. Send a file with one bad amount.
  const csv = await readFile(invalidFile, 'utf8');
  const response = await api.post('/api/imports', { headers, data: csv });
  expect(response.status()).toBe(422);
  expect(await response.json()).toEqual({
    error: 'Subtotal must be a positive USD amount with at most two decimal places.',
  });

  // 2. Confirm that even the valid row was rejected.
  const list = await api.get('/api/invoices');
  expect(list.status()).toBe(200);
  expect(await list.json()).toEqual({ invoices: [] });
});

test('11-03 Keep the original invoice when a CSV reference already exists', async ({ api }) => {
  // 1. Save the reference used by the second CSV row.
  const original = await createInvoice(api, {
    reference: 'IMPORT-102', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });

  // 2. Import the file and check which reference caused the conflict.
  const csv = await readFile(validFile, 'utf8');
  const response = await api.post('/api/imports', { headers, data: csv });
  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ error: 'Invoice IMPORT-102 already exists.' });

  // 3. Confirm the original is unchanged and the other row was not added.
  const list = await api.get('/api/invoices');
  expect(list.status()).toBe(200);
  expect(await list.json()).toEqual({ invoices: [original] });
});
