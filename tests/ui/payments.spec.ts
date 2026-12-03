/**
 * Practice a native confirm dialog, drag and drop, keyboard actions, and verifying the
 * saved payment after reload or via HTTP.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('Confirm dialog and drag and drop save a matched payment after reload', async ({ page, signedIn }) => {
  const { workspace } = signedIn;
  const { invoiceForm, invoiceTable, paymentMatching } = workspace;
  const invoiceData = newInvoiceData();
  const row = invoiceTable.invoiceRow(invoiceData.reference);

  await test.step('Create an open invoice through the UI', async () => {
    await workspace.open();
    await invoiceForm.fillInvoiceFields(invoiceData);
    await invoiceForm.saveButton.click();
    await expect(row.getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Dismiss the native confirmation and leave the invoice open', async () => {
    const prompt = await invoiceTable.answerPaymentDialog(invoiceData.reference, 'dismiss');
    expect(prompt).toEqual({ type: 'confirm', message: `Record payment for ${invoiceData.reference}?` });
    await expect(row.getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Accept the confirmation and find the paid invoice in the unmatched list', async () => {
    await invoiceTable.answerPaymentDialog(invoiceData.reference, 'accept');
    await expect(row).toHaveCount(0);
    await expect(paymentMatching.paymentToMatch(invoiceData.reference)).toBeVisible();

    await invoiceTable.paidOrMatchedCheckbox.check();
    await expect(row.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
  });

  await test.step('Drag the payment card into Matched payments', async () => {
    const card = paymentMatching.paymentToMatch(invoiceData.reference);
    // Start on the card itself, above the embedded Match button.
    await card.dragTo(paymentMatching.matchedPayments, { sourcePosition: { x: 8, y: 8 } });

    await expect(paymentMatching.message).toHaveText(`Matched payment for ${invoiceData.reference}.`);
    await expect(paymentMatching.paymentToMatch(invoiceData.reference)).toHaveCount(0);
    await expect(paymentMatching.matchedPayment(invoiceData.reference)).toBeVisible();
  });

  await test.step('Reload and verify the payment is still matched', async () => {
    await page.reload();
    await invoiceTable.paidOrMatchedCheckbox.check();
    await expect(row.getByRole('cell', { name: 'Reconciled', exact: true })).toBeVisible();
    await expect(paymentMatching.matchedPayment(invoiceData.reference)).toBeVisible();
  });
});

test('Press Enter on Match to save a paid invoice as Reconciled', async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { paymentMatching } = workspace;
  const invoiceData = newInvoiceData();

  await test.step('Create a paid invoice and open the reconciliation panel', async () => {
    await api.createTestInvoice(invoiceData);
    const payment = await api.recordPayment(invoiceData.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();
    await expect(paymentMatching.paymentToMatch(invoiceData.reference)).toBeVisible();
  });

  await test.step('Press Enter on the Match button and verify the saved state', async () => {
    await paymentMatching.matchPaymentButton(invoiceData.reference).press('Enter');
    await expect(paymentMatching.matchedPayment(invoiceData.reference)).toBeVisible();
    const saved = await api.getInvoice(invoiceData.reference);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});
