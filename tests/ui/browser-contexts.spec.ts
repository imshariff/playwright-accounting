import { invoiceDraft } from '../data/invoices';
import { expect, test } from '../fixtures';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';

test('opens the invoice preview in a new tab with the ledger session', async ({ page, signedIn }) => {
  const { api, workspace } = signedIn;
  const draft = invoiceDraft({ subtotal: '50.00' });

  await test.step('Seed an invoice and open the workspace', async () => {
    await api.seedInvoice(draft);
    await workspace.open();
  });

  const preview = await test.step('Listen for the next tab, then click the invoice preview link', async () => {
    const [tab] = await Promise.all([
      page.context().waitForEvent('page'),
      workspace.ledger.previewLink(draft.reference).click(),
    ]);
    return tab;
  });

  try {
    await test.step('Verify the preview shares the original context and displays the invoice', async () => {
      expect(preview.context()).toBe(page.context());
      await expect(preview.getByRole('heading', { name: 'Invoice preview' })).toBeVisible();
      const details = preview.getByRole('main').locator('dl');
      await expect(details).toContainText(draft.reference);
      await expect(details).toContainText(draft.customer);
      await expect(details).toContainText('$53.75');
      await expect(workspace.heading).toBeVisible();
    });
  } finally {
    await preview.close();
  }
});

test('reuses a storage-state snapshot while a fresh context stays signed out', async ({ page, signedIn, browser, baseURL }) => {
  const draft = invoiceDraft();

  const storageState = await test.step('Seed the signed-in ledger and snapshot its cookies', async () => {
    await signedIn.api.seedInvoice(draft);
    // The snapshot stays in memory because it contains session cookies.
    return page.context().storageState();
  });

  await test.step('Restore the snapshot in another context and open the same ledger', async () => {
    const restored = await browser.newContext({ baseURL, storageState });
    try {
      const workspace = new WorkspacePage(await restored.newPage());
      await workspace.open();
      await expect(workspace.ledger.row(draft.reference)).toBeVisible();
    } finally {
      await restored.close();
    }
  });

  await test.step('Open the protected workspace in a fresh context and verify the login redirect', async () => {
    const anonymous = await browser.newContext({ baseURL });
    try {
      const guestPage = await anonymous.newPage();
      await new WorkspacePage(guestPage).open();
      await expect(new LoginPage(guestPage).heading).toBeVisible();
    } finally {
      await anonymous.close();
    }
  });
});
