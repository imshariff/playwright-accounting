import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test('takes a new invoice from open through paid to reconciled', async ({ page, signedIn }) => {
  const { workspace } = signedIn;
  const { invoiceForm, ledger, reconciliation } = workspace;
  const draft = invoiceDraft();
  const row = ledger.row(draft.reference);

  await test.step('Create an open invoice through the UI', async () => {
    await workspace.open();
    await invoiceForm.fillDetails(draft);
    await invoiceForm.saveButton.click();
    await expect(row.getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Dismiss the native confirmation and leave the invoice open', async () => {
    const prompt = await ledger.recordPayment(draft.reference, 'dismiss');
    expect(prompt).toEqual({ type: 'confirm', message: `Record payment for ${draft.reference}?` });
    await expect(row.getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Accept the confirmation and find the paid invoice in the unmatched list', async () => {
    await ledger.recordPayment(draft.reference, 'accept');
    await expect(row).toHaveCount(0);
    await expect(reconciliation.unmatchedPayment(draft.reference)).toBeVisible();

    await ledger.includeSettled.check();
    await expect(row.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
  });

  await test.step('Drag the payment card into Matched payments', async () => {
    const card = reconciliation.unmatchedPayment(draft.reference);
    // Start on the card itself, above the embedded Match button.
    await card.dragTo(reconciliation.matchedGroup, { sourcePosition: { x: 8, y: 8 } });

    await expect(reconciliation.message).toHaveText(`Matched payment for ${draft.reference}.`);
    await expect(reconciliation.unmatchedPayment(draft.reference)).toHaveCount(0);
    await expect(reconciliation.matchedPayment(draft.reference)).toBeVisible();
  });

  await test.step('Reload and confirm the reconciled status persisted', async () => {
    await page.reload();
    await ledger.includeSettled.check();
    await expect(row.getByRole('cell', { name: 'Reconciled', exact: true })).toBeVisible();
    await expect(reconciliation.matchedPayment(draft.reference)).toBeVisible();
  });
});

test('matches a paid invoice using the keyboard', async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { reconciliation } = workspace;
  const draft = invoiceDraft();

  await test.step('Seed a paid invoice and open the reconciliation panel', async () => {
    await api.seedInvoice(draft);
    const payment = await api.recordPayment(draft.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();
    await expect(reconciliation.unmatchedPayment(draft.reference)).toBeVisible();
  });

  await test.step('Press Enter on the Match button and verify the saved state', async () => {
    await reconciliation.matchButton(draft.reference).press('Enter');
    await expect(reconciliation.matchedPayment(draft.reference)).toBeVisible();
    const saved = await api.getInvoice(draft.reference);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});
