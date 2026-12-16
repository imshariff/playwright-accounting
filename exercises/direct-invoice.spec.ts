import { expect, test } from '@playwright/test';
import { demoCredentials } from '../demo/contracts';
import { LoginPage } from '../tests/pages/login.page';
import { WorkspacePage } from '../tests/pages/workspace.page';

// Lesson 06. Start as a guest so you can see exactly where both objects come from.
test('Create an invoice using the page objects directly', async ({ page }) => {
  const login = new LoginPage(page);
  const workspace = new WorkspacePage(page);
  const invoice = {
    reference: 'INV-1001',
    customer: 'Northwind Studio',
    subtotal: '125.00',
  };

  try {
    await login.open();
    await login.signIn(demoCredentials);
    await expect(workspace.heading).toBeVisible();

    const form = workspace.invoiceForm;
    await form.fillInvoiceFields(invoice);
    await form.taxCode.selectOption('STANDARD');
    await form.saveButton.click();

    const row = workspace.invoiceTable.getInvoiceRow(invoice.reference);
    await expect(row.getByRole('cell')).toHaveText([
      invoice.reference, invoice.customer, '$125.00', '$9.38', '$134.38', 'Open', /Preview.*Record payment/,
    ]);
  } finally {
    // Lesson 07 moves this repeated cleanup into the signedInSession fixture.
    const logout = await page.request.delete('/api/session');
    expect(logout.status()).toBe(204);
  }
});
