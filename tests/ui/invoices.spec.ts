/**
 * Practice filling a form, selecting a tax option, waiting for a POST response, checking
 * table cells, and attaching a screenshot.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('Dropdown and web table verify invoice creation with HTTP 201 and correct tax totals', {
  tag: ['@smoke', '@tax'],
}, async ({ page, signedIn }, testInfo) => {
  const { invoiceForm, invoiceTable } = signedIn.workspace;
  const invoiceData = newInvoiceData({ subtotal: '125.00' });

  await test.step('Open the workspace and enter the invoice details', async () => {
    await signedIn.workspace.open();
    await invoiceForm.fillInvoiceFields(invoiceData);
    await invoiceForm.taxCode.selectOption(invoiceData.taxCode);
  });

  await test.step('Click Save and verify the create request succeeded', async () => {
    // Start the POST listener before Save. Promise.all waits for both, and [response] takes the first result.
    const [response] = await Promise.all([
      page.waitForResponse((candidate) => new URL(candidate.url()).pathname === '/api/invoices'
        && candidate.request().method() === 'POST'),
      invoiceForm.saveButton.click(),
    ]);

    expect(response.status()).toBe(201);
  });

  await test.step('Check the confirmation and the dollar amounts in the ledger', async () => {
    await expect(invoiceForm.message).toHaveText(`Created invoice ${invoiceData.reference}.`);
    await expect(invoiceTable.invoiceRow(invoiceData.reference).getByRole('cell')).toHaveText([
      invoiceData.reference,
      invoiceData.customer,
      '$125.00',
      '$9.38',
      '$134.38',
      'Open',
      /Preview.*Record payment/,
    ]);
  });

  await test.step('Attach the successful ledger view to the report', async () => {
    await testInfo.attach('Invoice ledger screenshot', {
      body: await page.screenshot({ animations: 'disabled' }),
      contentType: 'image/png',
    });
  });
});

test('Duplicate reference shows a form alert and editing the field saves a new invoice', async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { invoiceForm, invoiceTable } = workspace;
  const original = newInvoiceData({ reference: 'ALREADY-001' });
  const invoiceData = newInvoiceData({ reference: original.reference, customer: 'Second Customer' });
  const correctedReference = 'CORRECTED-001';

  await test.step('Start with an existing invoice in the ledger', async () => {
    await api.createTestInvoice(original);
    await workspace.open();
  });

  await test.step('Submit the duplicate reference and verify the conflict', async () => {
    await invoiceForm.fillInvoiceFields(invoiceData);
    await invoiceForm.saveButton.click();
    await expect(invoiceForm.error).toHaveText(`Invoice ${original.reference} already exists.`);
    await expect(invoiceTable.invoiceRow(original.reference)).toContainText(original.customer);
  });

  await test.step('Change only the reference and save the corrected invoice', async () => {
    await invoiceForm.reference.fill(correctedReference);
    await invoiceForm.saveButton.click();
    await expect(invoiceForm.message).toHaveText(`Created invoice ${correctedReference}.`);
    await expect(invoiceTable.invoiceRow(correctedReference)).toContainText(invoiceData.customer);
  });
});
