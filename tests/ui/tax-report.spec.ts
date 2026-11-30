import { invoice } from '../data/invoices';
import { expect, test } from '../support/fixtures';

test.afterEach(async ({ accounting }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    await testInfo.attach('Final tax page URL', {
      body: accounting.workspace.page.url(),
      contentType: 'text/plain',
    });
  }
});

test('generates an asynchronous sales-tax report for mixed invoice types', { tag: '@tax' }, async ({ accounting }) => {
  const { api, workspace } = accounting;
  await api.seedInvoice(invoice({ subtotal: '100.00' }));
  await api.seedInvoice(invoice({ subtotal: '50.00', taxCode: 'ZERO' }));
  await workspace.open();

  await workspace.tax.generate();

  await expect(workspace.tax.feedback).toHaveText('Tax report ready.');
  await expect(workspace.tax.taxDue).toHaveText('$7.50');
  await expect(workspace.tax.grandTotal).toHaveText('$157.50');
});

test('shows a service error and builds the report after the analyst retries', { tag: '@tax' }, async ({ accounting }) => {
  const { api, workspace } = accounting;
  await api.seedInvoice(invoice({ subtotal: '100.00' }));
  await workspace.page.route('**/api/tax-jobs', async (route) => {
    await route.fulfill({ status: 503, json: { error: 'Tax service is temporarily unavailable.' } });
  }, { times: 1 });
  await workspace.open();

  await test.step('Show the service error on the first request', async () => {
    await workspace.tax.generate();
    await expect(workspace.tax.error).toHaveText('Tax service is temporarily unavailable.');
  });

  await test.step('Retry through the real tax endpoint', async () => {
    await workspace.tax.generate();
    await expect(workspace.tax.feedback).toHaveText('Tax report ready.');
    await expect(workspace.tax.error).toBeHidden();
    await expect(workspace.tax.taxDue).toHaveText('$7.50');
  });
});
