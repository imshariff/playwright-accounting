import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';

test('creates a taxable invoice and shows the calculated totals', {
  tag: ['@smoke', '@tax'],
}, async ({ page, signedIn }, testInfo) => {
  const { invoiceForm, ledger } = signedIn.workspace;
  const draft = invoiceDraft({ subtotal: '125.00' });

  await test.step('Open the workspace and enter the invoice details', async () => {
    await signedIn.workspace.open();
    await invoiceForm.fillDetails(draft);
    await invoiceForm.taxCode.selectOption(draft.taxCode);
  });

  await test.step('Click Save and verify the create request succeeded', async () => {
    // Start listening before the click. Match POST so the ledger's GET refresh cannot satisfy the wait.
    const [response] = await Promise.all([
      page.waitForResponse((candidate) => new URL(candidate.url()).pathname === '/api/invoices'
        && candidate.request().method() === 'POST'),
      invoiceForm.saveButton.click(),
    ]);

    expect(response.status()).toBe(201);
  });

  await test.step('Check the confirmation and the dollar amounts in the ledger', async () => {
    await expect(invoiceForm.message).toHaveText(`Created invoice ${draft.reference}.`);
    await expect(ledger.row(draft.reference).getByRole('cell')).toHaveText([
      draft.reference,
      draft.customer,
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

test('recovers from a duplicate invoice reference by editing the form', async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { invoiceForm, ledger } = workspace;
  const original = invoiceDraft({ reference: 'ALREADY-001' });
  const draft = invoiceDraft({ reference: original.reference, customer: 'Second Customer' });
  const correctedReference = 'CORRECTED-001';

  await test.step('Start with an existing invoice in the ledger', async () => {
    await api.seedInvoice(original);
    await workspace.open();
  });

  await test.step('Submit the duplicate reference and verify the conflict', async () => {
    await invoiceForm.fillDetails(draft);
    await invoiceForm.saveButton.click();
    await expect(invoiceForm.error).toHaveText(`Invoice ${original.reference} already exists.`);
    await expect(ledger.row(original.reference)).toContainText(original.customer);
  });

  await test.step('Change only the reference and save the corrected invoice', async () => {
    await invoiceForm.reference.fill(correctedReference);
    await invoiceForm.saveButton.click();
    await expect(invoiceForm.message).toHaveText(`Created invoice ${correctedReference}.`);
    await expect(ledger.row(correctedReference)).toContainText(draft.customer);
  });
});
