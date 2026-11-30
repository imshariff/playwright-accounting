import { csvFixtures, invoice } from '../data/invoices';
import { readInvoiceExport } from '../support/download';
import { expect, test } from '../support/fixtures';

test.describe('CSV import', () => {
  const existingReference = 'EXISTING-001';

  test.beforeEach(async ({ accounting }) => {
    await accounting.api.seedInvoice(invoice({ reference: existingReference }));
    await accounting.workspace.open();
  });

  test('uploads invoices with quoted customer names and mixed tax codes', { tag: '@files' }, async ({ accounting }) => {
    const { workspace } = accounting;
    await workspace.documents.importFile(csvFixtures.invoices);

    await expect(workspace.documents.feedback).toHaveText('Imported 2 invoices.');
    await expect(workspace.ledger.count).toHaveText('3 invoices shown.');
    await expect(workspace.ledger.row('IMPORT-101')).toContainText('Maple, Inc.');
    await expect(workspace.ledger.row('IMPORT-101').getByRole('cell', { name: '$107.50', exact: true })).toBeVisible();
    await expect(workspace.ledger.row('IMPORT-102').getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
  });

  test('shows an import error and keeps the prior ledger intact', { tag: '@files' }, async ({ accounting }) => {
    const { workspace } = accounting;
    await expect(workspace.ledger.count).toHaveText('1 invoice shown.');

    await workspace.documents.importFile(csvFixtures.invalid);

    await expect(workspace.documents.error).toHaveText(/Subtotal must be a positive USD amount/);
    await expect(workspace.ledger.count).toHaveText('1 invoice shown.');
    await expect(workspace.ledger.row(existingReference)).toBeVisible();
    await expect(workspace.ledger.row('IMPORT-201')).toHaveCount(0);
  });
});

test('downloads an invoice CSV with the expected schema and values', { tag: '@files' }, async ({ accounting }, testInfo) => {
  const { workspace, api } = accounting;
  const saved = await api.seedInvoice(invoice({ customer: 'Maple, Inc.', subtotal: '100.00' }));
  await workspace.open();

  const download = await workspace.documents.download();
  const rows = await readInvoiceExport(download, testInfo);

  expect(rows).toEqual([{
    reference: saved.reference,
    customer: 'Maple, Inc.',
    subtotalCents: '10000',
    taxCode: 'STANDARD',
    taxCents: '750',
    totalCents: '10750',
    status: 'Open',
  }]);
});
