import { invoice } from '../data/invoices';
import { expect, test } from '../support/fixtures';

test('creates a taxable invoice and shows the calculated totals', { tag: ['@smoke', '@tax'] }, async ({ accounting }, testInfo) => {
  const { workspace } = accounting;
  const draft = invoice({ subtotal: '125.00' });
  await workspace.open();

  const response = await test.step('Submit the invoice and capture the create response', async () => {
    const [created] = await Promise.all([
      workspace.page.waitForResponse((candidate) => new URL(candidate.url()).pathname === '/api/invoices'
        && candidate.request().method() === 'POST'),
      workspace.invoices.create(draft),
    ]);
    return created;
  });

  await test.step('Verify the accepted invoice and visible ledger amounts', async () => {
    expect(response.status()).toBe(201);
    await expect(workspace.invoices.feedback).toHaveText(`Created invoice ${draft.reference}.`);
    const row = workspace.ledger.row(draft.reference);
    await expect(row.getByRole('cell')).toHaveText([
      draft.reference, draft.customer, '$125.00', '$9.38', '$134.38', 'Open', /Preview.*Record payment/,
    ]);
  });

  await testInfo.attach('Invoice ledger screenshot', {
    body: await workspace.page.screenshot({ animations: 'disabled' }),
    contentType: 'image/png',
  });
});

test('recovers from a duplicate reference by submitting a corrected invoice', async ({ accounting }) => {
  const { api, workspace } = accounting;
  const existing = await api.seedInvoice(invoice({ reference: 'ALREADY-001' }));
  const draft = invoice({ reference: existing.reference, customer: 'Second Customer' });

  await workspace.open();
  await workspace.invoices.create(draft);

  await expect(workspace.invoices.error).toHaveText(`Invoice ${existing.reference} already exists.`);
  await expect(workspace.ledger.row(existing.reference)).toContainText(existing.customer);

  const corrected = invoice({ ...draft, reference: 'CORRECTED-001' });
  await workspace.invoices.create(corrected);
  await expect(workspace.invoices.feedback).toHaveText(`Created invoice ${corrected.reference}.`);
  await expect(workspace.ledger.row(corrected.reference)).toContainText(corrected.customer);
});

test('searches the ledger and moves an invoice to the settled filter after confirming payment', async ({ accounting }) => {
  const { api, workspace } = accounting;
  const first = await api.seedInvoice(invoice({ customer: 'Lime Design' }));
  const second = await api.seedInvoice(invoice({ customer: 'Birch Audio' }));

  await workspace.open();
  await expect(workspace.ledger.count).toHaveText('2 invoices shown.');

  await test.step('Hover over the settled filter and search by customer', async () => {
    await workspace.ledger.showFilterHint();
    await expect(workspace.ledger.filterHint).toHaveText('Shows paid and reconciled invoices.');
    await workspace.ledger.search('birch');
    await expect(workspace.ledger.row(second.reference)).toBeVisible();
    await expect(workspace.ledger.row(first.reference)).toHaveCount(0);
    await workspace.ledger.search('');
  });

  await test.step('Dismiss the dialog and keep the invoice open', async () => {
    const confirmation = await workspace.ledger.recordPayment(first.reference, 'dismiss');
    expect(confirmation).toEqual({ type: 'confirm', message: `Record payment for ${first.reference}?` });
    await expect(workspace.ledger.row(first.reference).getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Confirm payment and toggle the settled filter', async () => {
    await workspace.ledger.recordPayment(first.reference);
    await expect(workspace.ledger.row(first.reference)).toHaveCount(0);
    await workspace.ledger.settledFilter.check();
    await expect(workspace.ledger.row(first.reference).getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
    await workspace.ledger.settledFilter.uncheck();
    await expect(workspace.ledger.row(first.reference)).toHaveCount(0);
  });
});
