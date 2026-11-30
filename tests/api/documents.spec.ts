import { readFile } from 'node:fs/promises';
import { csvFixtures, invoice } from '../data/invoices';
import { expect, test } from '../support/fixtures';

test('rejects the whole batch when a later CSV row has an invalid subtotal', async ({ api }) => {
  const response = await api.importCsv(await readFile(csvFixtures.invalid, 'utf8'));

  expect(response.status()).toBe(422);
  expect(await response.json()).toHaveProperty('error', 'Subtotal must be a positive USD amount with at most two decimal places.');
  expect(await (await api.listInvoices()).json()).toEqual({ invoices: [] });
});

test('rejects a CSV conflict without inserting earlier rows', async ({ api }) => {
  const existing = await api.seedInvoice(invoice({ reference: 'IMPORT-102' }));
  const response = await api.importCsv(await readFile(csvFixtures.invoices, 'utf8'));

  expect(response.status()).toBe(409);
  expect(await response.json()).toEqual({ error: 'Invoice IMPORT-102 already exists.' });
  expect(await (await api.listInvoices()).json()).toEqual({ invoices: [existing] });
});
