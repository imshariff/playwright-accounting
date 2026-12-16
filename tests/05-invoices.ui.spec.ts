import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';

// 05 · fixtures.ts signs in and supplies invoices. Its methods live in InvoicePage.ts.
test('05-01 Save an invoice and check the POST and displayed total', {
  tag: ['@smoke', '@tax'],
}, async ({ page, invoices }, testInfo) => {
  // 1. Repeat 02-01 with the login handled by our fixture.
  await invoices.open();
  const invoice = { reference: 'INV-101', customer: 'River Books', subtotal: '125.00' };
  await invoices.fillInvoice(invoice);
  await invoices.taxCode.selectOption('STANDARD');

  // 2. Start listening before the click. The page also sends a GET to the same URL.
  const saveResponse = page.waitForResponse(response =>
    response.url().endsWith('/api/invoices') && response.request().method() === 'POST'
  );
  await invoices.saveButton.click();
  const response = await saveResponse;
  expect(response.status()).toBe(201);

  // 3. A successful POST alone cannot prove the screen shows the right amounts.
  await expect(invoices.message).toHaveText('Created invoice INV-101.');
  const row = invoices.getRow('INV-101');
  await expect(row.getByRole('cell')).toHaveText([
    'INV-101', 'River Books', '$125.00', '$9.38', '$134.38', 'Open', /Preview.*Record payment/,
  ]);

  // 4. Attach the saved invoice to this test's HTML report.
  const screenshot = await page.screenshot({ animations: 'disabled' });
  await testInfo.attach('Saved invoice', { body: screenshot, contentType: 'image/png' });
});

test('05-02 Correct a duplicate reference without retyping the invoice', async ({ page, invoices }) => {
  // 1. Save the first invoice via the browser's API session.
  await createInvoice(page.request, {
    reference: 'INV-101', customer: 'River Books', subtotal: '125.00', taxCode: 'STANDARD',
  });
  await invoices.open();

  // 2. Try the same reference for another customer.
  const duplicate = { reference: 'INV-101', customer: 'City Books', subtotal: '50.00' };
  await invoices.fillInvoice(duplicate);
  await invoices.saveButton.click();
  await expect(invoices.error).toHaveText('Invoice INV-101 already exists.');
  await expect(invoices.getRow('INV-101')).toContainText('River Books');
  await expect(invoices.customer).toHaveValue('City Books');
  await expect(invoices.subtotal).toHaveValue('50.00');

  // 3. Change only the reference and save again.
  await invoices.reference.fill('INV-102');
  await invoices.saveButton.click();
  await expect(invoices.message).toHaveText('Created invoice INV-102.');
  await expect(invoices.getRow('INV-102')).toContainText('City Books');
});

test('05-03 Show paid invoices and search by customer', async ({ page, invoices }) => {
  // 1. Create two invoices and pay only the second one.
  await createInvoice(page.request, {
    reference: 'INV-101', customer: 'Lime Design', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoice(page.request, {
    reference: 'INV-102', customer: 'Birch Audio', subtotal: '50.00', taxCode: 'ZERO',
  });
  const payment = await page.request.put('/api/invoices/INV-102/payment');
  expect(payment.status()).toBe(200);

  // 2. The table starts with open invoices only.
  await invoices.open();
  const openRow = invoices.getRow('INV-101');
  const paidRow = invoices.getRow('INV-102');
  await expect(page.getByText('1 invoice shown.')).toBeVisible();
  await expect(openRow).toBeVisible();
  await expect(paidRow).toHaveCount(0);

  // 3. Read the hint and include paid invoices.
  await page.getByText('Include settled invoices', { exact: true }).hover();
  await expect(page.getByRole('tooltip')).toHaveText('Shows paid and reconciled invoices.');
  const includePaid = page.getByLabel('Include settled invoices');
  await includePaid.check();
  await expect(page.getByText('2 invoices shown.')).toBeVisible();
  await expect(paidRow).toBeVisible();

  // 4. Search for Birch and then clear the search.
  const search = page.getByLabel('Search invoices');
  await search.fill('birch');
  await expect(paidRow).toBeVisible();
  await expect(openRow).toHaveCount(0);
  await search.clear();
  await expect(page.getByText('2 invoices shown.')).toBeVisible();
  await expect(openRow).toBeVisible();
  await expect(paidRow).toBeVisible();

  // 5. Return to open invoices only.
  await includePaid.uncheck();
  await expect(paidRow).toHaveCount(0);
  await expect(openRow).toBeVisible();
});
