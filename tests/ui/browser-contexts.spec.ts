/**
 * Practice a new-tab event, shared cookies, and restoring sign-in with storageState in a
 * fresh browser context.
 */

import { buildInvoiceData } from '../data/invoice-data';
import { expect, test } from '../fixtures';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';

test('Open the invoice preview in a new tab', async ({ page, signedInSession }) => {
  const { api, workspace } = signedInSession;
  const invoiceData = buildInvoiceData({ subtotal: '50.00' });

  await test.step('Save an invoice and open the workspace', async () => {
    await api.seedInvoice(invoiceData);
    await workspace.open();
  });

  const preview = await test.step('Listen for a new tab before clicking Preview', async () => {
    // Listen on the context before Preview opens a new page in that context.
    const [tab] = await Promise.all([
      page.context().waitForEvent('page'),
      workspace.invoiceTable.getPreviewLink(invoiceData.reference).click(),
    ]);
    return tab;
  });

  try {
    await test.step('Check the session and invoice in the new tab', async () => {
      expect(preview.context()).toBe(page.context());
      await expect(preview.getByRole('heading', { name: 'Invoice preview' })).toBeVisible();
      const previewDetails = preview.getByRole('main').locator('dl');
      await expect(previewDetails).toContainText(invoiceData.reference);
      await expect(previewDetails).toContainText(invoiceData.customer);
      await expect(previewDetails).toContainText('$53.75');
      await expect(workspace.heading).toBeVisible();
    });
  } finally {
    await preview.close();
  }
});

test('Restore a saved login and check that a guest must sign in', async ({ page, signedInSession, browser, baseURL }) => {
  const invoiceData = buildInvoiceData();

  const storageState = await test.step('Save an invoice and copy the login state', async () => {
    await signedInSession.api.seedInvoice(invoiceData);
    // The saved browser state stays in memory because it contains session cookies.
    return page.context().storageState();
  });

  await test.step('Restore the login in a new context and find the invoice', async () => {
    // storageState carries the session cookie. baseURL lets this manually created context use relative URLs.
    const restoredContext = await browser.newContext({ baseURL, storageState });
    try {
      const workspace = new WorkspacePage(await restoredContext.newPage());
      await workspace.open();
      await expect(workspace.invoiceTable.getInvoiceRow(invoiceData.reference)).toBeVisible();
    } finally {
      await restoredContext.close();
    }
  });

  await test.step('Open the workspace as a guest and check the redirect', async () => {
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
