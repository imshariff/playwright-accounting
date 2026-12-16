/**
 * Practice waiting for a ready message and using a one-time route stub to check how the UI
 * recovers from HTTP 503.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';

test('Check tax and total for two invoices', { tag: '@tax' }, async ({ signedInSession }) => {
  const { api, workspace } = signedInSession;
  const { tax } = workspace;

  await test.step('Save one taxable invoice and one with zero tax', async () => {
    await api.seedInvoice(buildInvoiceData({ subtotal: '100.00' }));
    await api.seedInvoice(buildInvoiceData({ subtotal: '50.00', taxCode: 'ZERO' }));
    await workspace.open();
  });

  await test.step('Generate the report and wait for it to finish', async () => {
    await tax.generateReportButton.click();
    // This assertion retries until the browser finishes polling the server.
    await expect(tax.message).toHaveText('Tax report ready.');
  });

  await test.step('Check tax and total', async () => {
    await expect(tax.taxDue).toHaveText('$7.50');
    await expect(tax.invoiceTotal).toHaveText('$157.50');
  });
});

test('Show a 503 error and generate the report on the next try', { tag: '@tax' }, async ({ page, signedInSession }) => {
  const { api, workspace } = signedInSession;
  const { tax } = workspace;

  await test.step('Return 503 for the first report request', async () => {
    await api.seedInvoice(buildInvoiceData({ subtotal: '100.00' }));
    // A one-shot route makes the error repeatable while the retry reaches the real server.
    await page.route('**/api/tax-jobs', (route) => route.fulfill({
      status: 503,
      json: { error: 'Tax service is temporarily unavailable.' },
    }), { times: 1 });
    await workspace.open();
  });

  await test.step('Generate the report and check the error', async () => {
    await tax.generateReportButton.click();
    await expect(tax.error).toHaveText('Tax service is temporarily unavailable.');
  });

  await test.step('Try again and check the real report', async () => {
    await tax.generateReportButton.click();
    await expect(tax.message).toHaveText('Tax report ready.');
    await expect(tax.error).toBeHidden();
    await expect(tax.taxDue).toHaveText('$7.50');
  });
});
