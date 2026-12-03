/**
 * Practice waiting for a ready message and using a one-time route stub to check how the UI
 * recovers from HTTP 503.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('Wait for the report ready message and verify tax and invoice totals', { tag: '@tax' }, async ({ signedIn }) => {
  const { api, workspace } = signedIn;
  const { tax } = workspace;

  await test.step('Create one taxable and one zero-rated invoice', async () => {
    await api.createTestInvoice(newInvoiceData({ subtotal: '100.00' }));
    await api.createTestInvoice(newInvoiceData({ subtotal: '50.00', taxCode: 'ZERO' }));
    await workspace.open();
  });

  await test.step('Generate the report and wait for the ready message', async () => {
    await tax.generateButton.click();
    // This assertion retries until the browser finishes polling the server.
    await expect(tax.message).toHaveText('Tax report ready.');
  });

  await test.step('Verify the calculated tax and invoice total', async () => {
    await expect(tax.taxDue).toHaveText('$7.50');
    await expect(tax.grandTotal).toHaveText('$157.50');
  });
});

test('Stub one HTTP 503 with page.route and verify the next report succeeds', { tag: '@tax' }, async ({ page, signedIn }) => {
  const { api, workspace } = signedIn;
  const { tax } = workspace;

  await test.step('Prepare an invoice and fail the next report request with 503', async () => {
    await api.createTestInvoice(newInvoiceData({ subtotal: '100.00' }));
    // A one-shot route makes the error repeatable while the retry reaches the real server.
    await page.route('**/api/tax-jobs', (route) => route.fulfill({
      status: 503,
      json: { error: 'Tax service is temporarily unavailable.' },
    }), { times: 1 });
    await workspace.open();
  });

  await test.step('Generate the report and verify the service error is visible', async () => {
    await tax.generateButton.click();
    await expect(tax.error).toHaveText('Tax service is temporarily unavailable.');
  });

  await test.step('Click Generate again and verify the real report succeeds', async () => {
    await tax.generateButton.click();
    await expect(tax.message).toHaveText('Tax report ready.');
    await expect(tax.error).toBeHidden();
    await expect(tax.taxDue).toHaveText('$7.50');
  });
});
