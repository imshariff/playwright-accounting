/**
 * Practice a native confirm dialog, drag and drop, keyboard actions, and verifying the
 * saved payment after reload or via HTTP.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Record and reconcile a payment, then verify after reload', async ({ page, signedInSession }) => {
  const { workspace } = signedInSession;
  const { invoiceForm, invoiceTable, paymentMatching } = workspace;
  const invoiceData = buildInvoiceData();
  const row = invoiceTable.getInvoiceRow(invoiceData.reference);

  await test.step('Save an invoice and check it is open', async () => {
    await workspace.open();
    await invoiceForm.fillInvoiceFields(invoiceData);
    await invoiceForm.saveButton.click();
    await expect(row.getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Cancel payment and check the invoice stays open', async () => {
    const dialogDetails = await invoiceTable.respondToPaymentConfirmation(invoiceData.reference, 'dismiss');
    expect(dialogDetails).toEqual({ type: 'confirm', message: `Record payment for ${invoiceData.reference}?` });
    await expect(row.getByRole('cell', { name: 'Open', exact: true })).toBeVisible();
  });

  await test.step('Confirm payment and check the paid status', async () => {
    await invoiceTable.respondToPaymentConfirmation(invoiceData.reference, 'accept');
    await expect(row).toHaveCount(0);
    await expect(paymentMatching.getUnmatchedPayment(invoiceData.reference)).toBeVisible();

    await invoiceTable.includeSettledCheckbox.check();
    await expect(row.getByRole('cell', { name: 'Paid', exact: true })).toBeVisible();
  });

  await test.step('Drag the payment to Matched payments', async () => {
    const card = paymentMatching.getUnmatchedPayment(invoiceData.reference);
    // Start on the card itself, above the embedded Match button.
    await card.dragTo(paymentMatching.matchedPayments, { sourcePosition: { x: 8, y: 8 } });

    await expect(paymentMatching.message).toHaveText(`Matched payment for ${invoiceData.reference}.`);
    await expect(paymentMatching.getUnmatchedPayment(invoiceData.reference)).toHaveCount(0);
    await expect(paymentMatching.getMatchedPayment(invoiceData.reference)).toBeVisible();
  });

  await test.step('Reload and check the saved status', async () => {
    await page.reload();
    await invoiceTable.includeSettledCheckbox.check();
    await expect(row.getByRole('cell', { name: 'Reconciled', exact: true })).toBeVisible();
    await expect(paymentMatching.getMatchedPayment(invoiceData.reference)).toBeVisible();
  });
});

test('Match a paid invoice with Enter and check the saved status', async ({ signedInSession }) => {
  const { api, workspace } = signedInSession;
  const { paymentMatching } = workspace;
  const invoiceData = buildInvoiceData();

  await test.step('Pay an invoice through the API', async () => {
    await api.seedInvoice(invoiceData);
    const payment = await api.recordPayment(invoiceData.reference);
    expect(payment.status()).toBe(200);
    await workspace.open();
    await expect(paymentMatching.getUnmatchedPayment(invoiceData.reference)).toBeVisible();
  });

  await test.step('Press Enter on Match and check the status through the API', async () => {
    await paymentMatching.getMatchButton(invoiceData.reference).press('Enter');
    await expect(paymentMatching.getMatchedPayment(invoiceData.reference)).toBeVisible();
    const saved = await api.getInvoice(invoiceData.reference);
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
  });
});
