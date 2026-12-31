import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';
import { InvoicePage } from './pages/InvoicePage';
import { PreviewPage } from './pages/PreviewPage';
import { LoginPage } from './pages/LoginPage';

test('12-01 Open an invoice preview in another tab', async ({ page, invoicePage }) => {
  // 1. Prepare one invoice and open the workspace.
  await createInvoiceViaApi(page.request, {
    reference: 'INV-101', customer: 'River Books', subtotal: '50.00', taxCode: 'STANDARD',
  });
  await invoicePage.open();

  // 2. Get the new tab from our page method and create its own page object.
  const previewTab = await invoicePage.openPreview('INV-101');
  const previewPage = new PreviewPage(previewTab);
  await expect(previewPage.heading).toBeVisible();
  await expect(previewPage.details).toContainText('INV-101');
  await expect(previewPage.details).toContainText('$53.75');

  // 3. Close the new tab. The original tab should still be open.
  await previewPage.close();
  await expect(invoicePage.heading).toBeVisible();
});

test('12-02 Reuse a login with storageState', async ({ page, invoicePage, browser, baseURL }) => {
  // 1. Keep this signed-in session in memory.
  await invoicePage.open();
  const storageState = await page.context().storageState();

  // 2. Open a separate browser context with the saved login.
  const restoredContext = await browser.newContext({ baseURL, storageState });
  try {
    const tab = await restoredContext.newPage();
    const restoredInvoicePage = new InvoicePage(tab);
    await restoredInvoicePage.open();
    await expect(restoredInvoicePage.heading).toBeVisible();
  } finally {
    await restoredContext.close();
  }

  // 3. A fresh context without the saved login must go to login.
  const guestContext = await browser.newContext({ baseURL });
  try {
    const tab = await guestContext.newPage();
    const guestInvoicePage = new InvoicePage(tab);
    const guestLoginPage = new LoginPage(tab);
    await guestInvoicePage.open();
    await expect(guestLoginPage.heading).toBeVisible();
  } finally {
    await guestContext.close();
  }
});
