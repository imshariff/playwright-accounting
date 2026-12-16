import { test, expect } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { InvoicePage } from './InvoicePage';

// Cleanup runs LAST, even after a failed check. Lesson 05 shares it across tests.
test.afterEach(async ({ page }) => {
  const logout = await page.request.delete('/api/session');
  expect(logout.status()).toBe(204);
});

// 02 · Follow fillInvoice and getRow with F12. Both are in InvoicePage.ts.
test('02-01 Create a $125 invoice and check tax and total', { tag: '@practice' }, async ({ page }) => {
  // 1. Sign in as in lesson 01. The browser opens the workspace.
  await page.goto('/login');
  await page.getByLabel('Email').fill(demoCredentials.email);
  await page.getByLabel('Password').fill(demoCredentials.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/workspace$/);

  // 2. Create the page object and enter the invoice shown below.
  const invoices = new InvoicePage(page);
  const invoice = { reference: 'INV-101', customer: 'River Books', subtotal: '125.00' };
  await invoices.fillInvoice(invoice);
  await invoices.taxCode.selectOption('STANDARD');

  // 3. Save and wait for the confirmation.
  await invoices.saveButton.click();
  await expect(invoices.message).toHaveText('Created invoice INV-101.');

  // 4. Check the saved row. The demo rounds $9.375 tax to $9.38.
  const row = invoices.getRow('INV-101');
  await expect(row).toContainText('River Books');
  await expect(row).toContainText('$125.00');
  await expect(row).toContainText('$9.38');
  await expect(row).toContainText('$134.38');
  await expect(row).toContainText('Open');
});
