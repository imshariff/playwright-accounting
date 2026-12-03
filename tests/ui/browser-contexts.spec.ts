/**
 * Practice a new-tab event, shared cookies, and restoring sign-in with storageState in a
 * fresh browser context.
 */

import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';

test('New tab popup opens the invoice preview with the same signed-in session', async ({ page, signedIn }) => {
  const { api, workspace } = signedIn;
  const invoiceData = newInvoiceData({ subtotal: '50.00' });

  await test.step('Create an invoice and open the workspace', async () => {
    await api.createTestInvoice(invoiceData);
    await workspace.open();
  });

  const preview = await test.step('Listen for the next tab, then click the invoice preview link', async () => {
    // Listen on the context before Preview opens a new page in that context.
    const [tab] = await Promise.all([
      page.context().waitForEvent('page'),
      workspace.invoiceTable.previewLink(invoiceData.reference).click(),
    ]);
    return tab;
  });

  try {
    await test.step('Verify the preview shares the original context and displays the invoice', async () => {
      expect(preview.context()).toBe(page.context());
      await expect(preview.getByRole('heading', { name: 'Invoice preview' })).toBeVisible();
      const details = preview.getByRole('main').locator('dl');
      await expect(details).toContainText(invoiceData.reference);
      await expect(details).toContainText(invoiceData.customer);
      await expect(details).toContainText('$53.75');
      await expect(workspace.heading).toBeVisible();
    });
  } finally {
    await preview.close();
  }
});

test('Storage state restores sign-in and a guest context redirects to login', async ({ page, signedIn, browser, baseURL }) => {
  const invoiceData = newInvoiceData();

  const storageState = await test.step('Create an invoice and save the signed-in browser state', async () => {
    await signedIn.api.createTestInvoice(invoiceData);
    // The saved browser state stays in memory because it contains session cookies.
    return page.context().storageState();
  });

  await test.step('Open a new context with the saved state and verify the invoice', async () => {
    // storageState carries the session cookie. baseURL lets this manually created context use relative URLs.
    const restoredContext = await browser.newContext({ baseURL, storageState });
    try {
      const workspace = new WorkspacePage(await restoredContext.newPage());
      await workspace.open();
      await expect(workspace.invoiceTable.invoiceRow(invoiceData.reference)).toBeVisible();
    } finally {
      await restoredContext.close();
    }
  });

  await test.step('Open the protected workspace in a fresh context and verify the login redirect', async () => {
    const guestContext = await browser.newContext({ baseURL });
    try {
      const guestPage = await guestContext.newPage();
      await new WorkspacePage(guestPage).open();
      await expect(new LoginPage(guestPage).heading).toBeVisible();
    } finally {
      await guestContext.close();
    }
  });
});
