import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';

// 08 · InvoicePage.ts handles the shared form. The tax controls below use Playwright directly.
test('08-01 Choose zero tax in an iframe and save with Enter', { tag: '@tax' }, async ({ page, invoices }) => {
  // 1. Fill the form in the main window.
  await invoices.open();
  await invoices.fillInvoice({ reference: 'TAX-101', customer: 'River Books', subtotal: '80.00' });

  // 2. The rate button lives inside the frame. The selected value appears outside it.
  await page.getByText('Browse tax rates').click();
  const guide = page.frameLocator('iframe[title="Tax rate guide"]');
  await guide.getByRole('button', { name: 'Use zero-rated (0%)' }).click();
  await expect(invoices.taxCode).toHaveValue('ZERO');
  await expect(page.getByText('Applied ZERO tax code.')).toBeVisible();

  // 3. Submit from the keyboard and check the saved tax.
  await invoices.subtotal.press('Enter');
  await expect(invoices.message).toHaveText('Created invoice TAX-101.');
  const row = invoices.getRow('TAX-101');
  await expect(row.getByRole('cell', { name: '$0.00', exact: true })).toBeVisible();
});

test('08-02 Open and close the tax policy inside Shadow DOM', { tag: '@tax' }, async ({ page, invoices }) => {
  // 1. The policy starts closed. Role locators work inside this open shadow root.
  await invoices.open();
  const button = page.getByRole('button', { name: 'Calculation policy' });
  const policy = page.getByText('Sales tax is rounded to the nearest cent per invoice.');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(policy).toBeHidden();

  // 2. Open the policy and check both the text and accessibility state.
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(policy).toBeVisible();

  // 3. Close it again.
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(policy).toBeHidden();
});

test('08-03 Add two invoices but charge tax on only one', { tag: '@tax' }, async ({ page, invoices }) => {
  // 1. Prepare $100 taxable and $50 tax-free.
  await createInvoice(page.request, {
    reference: 'TAX-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoice(page.request, {
    reference: 'TAX-102', customer: 'City Books', subtotal: '50.00', taxCode: 'ZERO',
  });

  // 2. Generate the report and let the assertion wait for the result.
  await invoices.open();
  await page.getByRole('button', { name: 'Generate tax report' }).click();
  await expect(page.getByText('Tax report ready.')).toBeVisible();

  // 3. Only the first invoice contributes tax.
  await expect(page.locator('#tax-due')).toHaveText('$7.50');
  await expect(page.locator('#tax-total')).toHaveText('$157.50');
});

test('08-04 Show a service error and allow a second attempt', { tag: '@tax' }, async ({ page, invoices }) => {
  // 1. Return a 503 error for the first request only.
  await createInvoice(page.request, {
    reference: 'TAX-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  const reason = 'Tax service is temporarily unavailable.';
  await page.route('**/api/tax-jobs', route => route.fulfill({
    status: 503, json: { error: reason },
  }), { times: 1 });

  // 2. Check the message that the user sees.
  await invoices.open();
  const generate = page.getByRole('button', { name: 'Generate tax report' });
  const error = page.getByRole('region', { name: 'Sales-tax report' }).getByRole('alert');
  await generate.click();
  await expect(error).toHaveText(reason);

  // 3. The second request reaches the real demo server.
  await generate.click();
  await expect(page.getByText('Tax report ready.')).toBeVisible();
  await expect(error).toBeHidden();
  await expect(page.locator('#tax-due')).toHaveText('$7.50');
});
