import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';
import { TaxSection } from './pages/TaxSection';

// 08 · TaxSection stores the tax controls on the same browser page as InvoicePage.
test('08-01 Select zero tax in an iframe', async ({ page, invoicePage }) => {
  const taxSection = new TaxSection(page);

  // 1. Enter a standard-rate invoice.
  await invoicePage.open();
  await invoicePage.enterInvoice({
    reference: 'TAX-101', customer: 'River Books', subtotal: '80.00', taxCode: 'STANDARD',
  });

  // 2. Choose zero tax from the iframe, then save.
  await taxSection.chooseZeroTax();
  await expect(invoicePage.taxCode).toHaveValue('ZERO');
  await invoicePage.saveInvoice();

  // 3. The tax should now be zero.
  await expect(invoicePage.invoiceTax('TAX-101')).toHaveText('$0.00');
  await expect(invoicePage.invoiceTotal('TAX-101')).toHaveText('$80.00');
});

test('08-02 Open and close the tax policy in Shadow DOM', async ({ page, invoicePage }) => {
  const taxSection = new TaxSection(page);

  // 1. Open the workspace. The policy starts hidden.
  await invoicePage.open();
  await expect(taxSection.policy).toBeHidden();

  // 2. Open the policy and then close it.
  await taxSection.togglePolicy();
  await expect(taxSection.policy).toBeVisible();
  await taxSection.togglePolicy();
  await expect(taxSection.policy).toBeHidden();
});

test('08-03 Generate a report for a taxable invoice', async ({ page, invoicePage }) => {
  const taxSection = new TaxSection(page);

  // 1. Save a $100 invoice and a $50 zero-tax invoice using the API.
  await createInvoiceViaApi(page.request, {
    reference: 'TAX-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoiceViaApi(page.request, {
    reference: 'TAX-102', customer: 'City Books', subtotal: '50.00', taxCode: 'ZERO',
  });

  // 2. Generate the report and wait for its result.
  await invoicePage.open();
  await taxSection.generateReport();
  await expect(taxSection.reportMessage).toHaveText('Tax report ready.');

  // 3. Only $100 is taxable. The total includes both invoices.
  await expect(taxSection.taxDue).toHaveText('$7.50');
  await expect(taxSection.total).toHaveText('$157.50');
});

test('08-04 Show a service error and allow a second attempt', async ({ page, invoicePage }) => {
  const taxSection = new TaxSection(page);
  await createInvoiceViaApi(page.request, {
    reference: 'TAX-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });

  // 1. Playwright replaces the next network response with a 503.
  // Mocking is test setup, so the route and fake response stay visible here.
  const reason = 'Tax service is temporarily unavailable.';
  await page.route('**/api/tax-jobs', route => route.fulfill({
    status: 503, json: { error: reason },
  }), { times: 1 });

  // 2. Show the error to the user.
  await invoicePage.open();
  await taxSection.generateReport();
  await expect(taxSection.reportError).toHaveText(reason);

  // 3. Try again. The real request should succeed.
  await taxSection.generateReport();
  await expect(taxSection.reportMessage).toHaveText('Tax report ready.');
  await expect(taxSection.reportError).toBeHidden();
});
