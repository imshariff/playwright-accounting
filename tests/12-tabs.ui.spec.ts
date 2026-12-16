import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';
import { InvoicePage } from './InvoicePage';

// 12 · A tab belongs to a browser context. Tabs in that context share cookies.
test('12-01 Open an invoice preview in another tab', async ({ page, invoices }) => {
  // 1. Create the invoice in the current session.
  await createInvoice(page.request, {
    reference: 'INV-101', customer: 'River Books', subtotal: '50.00', taxCode: 'STANDARD',
  });
  await invoices.open();

  // 2. Listen before opening Preview. The link uses target="_blank".
  const newTab = page.context().waitForEvent('page');
  const row = invoices.getRow('INV-101');
  await row.getByRole('link', { name: 'Preview' }).click();
  const preview = await newTab;

  // 3. Check the session and preview, then close only the new tab.
  expect(preview.context()).toBe(page.context());
  await expect(preview.getByRole('heading', { name: 'Invoice preview' })).toBeVisible();
  const details = preview.getByRole('main').locator('dl');
  await expect(details).toContainText('INV-101');
  await expect(details).toContainText('River Books');
  await expect(details).toContainText('$53.75');
  await preview.close();
  await expect(page.getByRole('heading', { name: 'Accounting workspace' })).toBeVisible();
});

test('12-02 Restore a login in one context and keep another as a guest', async ({ page, invoices, browser, baseURL }) => {
  // 1. Keep the session cookie in memory. It gives access to this invoice.
  await createInvoice(page.request, {
    reference: 'INV-102', customer: 'City Books', subtotal: '80.00', taxCode: 'ZERO',
  });
  await invoices.open();
  const storageState = await page.context().storageState();

  // 2. A context with the saved cookie can read the invoice.
  const restored = await browser.newContext({ baseURL, storageState });
  try {
    const tab = await restored.newPage();
    const restoredInvoices = new InvoicePage(tab);
    await restoredInvoices.open();
    await expect(restoredInvoices.getRow('INV-102')).toBeVisible();
  } finally {
    await restored.close();
  }

  // 3. A fresh context has no cookie and must sign in.
  const guest = await browser.newContext({ baseURL });
  try {
    const tab = await guest.newPage();
    await tab.goto('/workspace');
    await expect(tab).toHaveURL(/\/login$/);
    await expect(tab.getByRole('heading', { name: 'Sign in to your ledger' })).toBeVisible();
  } finally {
    await guest.close();
  }
});
