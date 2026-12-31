import { test, expect } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { LoginPage } from './pages/LoginPage';
import { InvoicePage } from './pages/InvoicePage';

// Runs last, even if an assertion fails. Lesson 05 moves cleanup into a fixture.
test.afterEach(async ({ page }) => {
  const logout = await page.request.delete('/api/session');
  expect(logout.status()).toBe(204);
});


// 02 · Read top to bottom. Both page objects use the same browser tab.
test('02-01 Create a $125 invoice and check its tax and total', { tag: '@practice' }, async ({ page }) => {
  const loginPage = new LoginPage(page);
  const invoicePage = new InvoicePage(page);

  // 1. Sign in.
  await loginPage.open();
  await loginPage.signIn(demoCredentials.email, demoCredentials.password);
  await expect(invoicePage.heading).toBeVisible();

  // 2. Enter the invoice (F12 on enterInvoice shows the four Playwright actions).
  await invoicePage.enterInvoice({
    reference: 'INV-101', customer: 'River Books', subtotal: '125.00', taxCode: 'STANDARD',
  });
  await invoicePage.saveInvoice();

  // 3. Check the confirmation and the values in the correct table columns.
  await expect(invoicePage.message).toHaveText('Created invoice INV-101.');
  await expect(invoicePage.invoiceTax('INV-101')).toHaveText('$9.38');
  await expect(invoicePage.invoiceTotal('INV-101')).toHaveText('$134.38');
  await expect(invoicePage.invoiceStatus('INV-101')).toHaveText('Open');
});
