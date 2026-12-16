/**
 * Practice filling a form, selecting a tax option, waiting for a POST response, checking
 * table cells, and attaching a screenshot.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Create an invoice and verify tax and total', {
  tag: ['@smoke', '@tax'],
}, async ({ page, signedInSession }, testInfo) => {
  // The fixture has already signed in. Follow signedInSession in tests/fixtures.ts.
  const workspace = signedInSession.workspace;
  const invoiceForm = workspace.invoiceForm;
  const invoiceTable = workspace.invoiceTable;
  const invoiceData = buildInvoiceData({ subtotal: '125.00' });

  await test.step('Open the workspace and fill the invoice', async () => {
    await workspace.open();
    await invoiceForm.fillInvoiceFields(invoiceData);
    await invoiceForm.taxCode.selectOption(invoiceData.taxCode);
  });

  await test.step('Save the invoice and check HTTP 201', async () => {
    // Start the POST listener before Save. Promise.all waits for both, and [response] takes the first result.
    const [response] = await Promise.all([
      page.waitForResponse((reply) => new URL(reply.url()).pathname === '/api/invoices'
        && reply.request().method() === 'POST'),
      invoiceForm.saveButton.click(),
    ]);

    expect(response.status()).toBe(201);
  });

  await test.step('Check the message, tax and total', async () => {
    await expect(invoiceForm.message).toHaveText(`Created invoice ${invoiceData.reference}.`);
    // getInvoiceRow finds the row. Playwright checks all seven cells in order.
    const row = invoiceTable.getInvoiceRow(invoiceData.reference);
    await expect(row.getByRole('cell')).toHaveText([
      invoiceData.reference,
      invoiceData.customer,
      '$125.00',
      '$9.38',
      '$134.38',
      'Open',
      /Preview.*Record payment/,
    ]);
  });

  await test.step('Attach a screenshot of the invoice table', async () => {
    await testInfo.attach('Invoice ledger screenshot', {
      body: await page.screenshot({ animations: 'disabled' }),
      contentType: 'image/png',
    });
  });
});

test('Reject a duplicate invoice and save it after correction', async ({ signedInSession }) => {
  const { api, workspace } = signedInSession;
  const { invoiceForm, invoiceTable } = workspace;
  const originalInvoice = buildInvoiceData({ reference: 'ALREADY-001' });
  const invoiceData = buildInvoiceData({ reference: originalInvoice.reference, customer: 'Second Customer' });
  const newReference = 'CORRECTED-001';

  await test.step('Save the first invoice through the API', async () => {
    await api.seedInvoice(originalInvoice);
    await workspace.open();
  });

  await test.step('Reuse the reference and check the error', async () => {
    await invoiceForm.fillInvoiceFields(invoiceData);
    await invoiceForm.saveButton.click();
    await expect(invoiceForm.error).toHaveText(`Invoice ${originalInvoice.reference} already exists.`);
    await expect(invoiceTable.getInvoiceRow(originalInvoice.reference)).toContainText(originalInvoice.customer);
  });

  await test.step('Change only the reference and save again', async () => {
    await invoiceForm.reference.fill(newReference);
    await invoiceForm.saveButton.click();
    await expect(invoiceForm.message).toHaveText(`Created invoice ${newReference}.`);
    await expect(invoiceTable.getInvoiceRow(newReference)).toContainText(invoiceData.customer);
  });
});
