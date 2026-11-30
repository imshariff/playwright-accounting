import { invoice } from '../data/invoices';
import { LoginPage } from '../pages/login.page';
import { WorkspacePage } from '../pages/workspace.page';
import { expect, test } from '../support/fixtures';

test('opens the invoice preview in a new tab with the ledger session', async ({ accounting }) => {
  const { api, workspace } = accounting;
  const saved = await api.seedInvoice(invoice({ subtotal: '50.00' }));
  await workspace.open();

  const preview = await workspace.ledger.openPreview(saved.reference);
  try {
    expect(preview.page.context()).toBe(workspace.page.context());
    await expect(preview.heading).toBeVisible();
    await expect(preview.details).toContainText(saved.reference);
    await expect(preview.details).toContainText(saved.customer);
    await expect(preview.details).toContainText('$53.75');
    await expect(workspace.heading).toBeVisible();
  } finally {
    await preview.page.close();
  }
});

test('reuses a storage-state snapshot while a fresh context stays signed out', async ({ accounting, browser, baseURL }) => {
  const { api, workspace } = accounting;
  const saved = await api.seedInvoice(invoice());
  const snapshot = await workspace.page.context().storageState();
  const restored = await browser.newContext({ baseURL, storageState: snapshot });
  const anonymous = await browser.newContext({ baseURL });

  try {
    const signedIn = new WorkspacePage(await restored.newPage());
    await signedIn.open();
    await expect(signedIn.ledger.row(saved.reference)).toBeVisible();

    const signedOutPage = await anonymous.newPage();
    await new WorkspacePage(signedOutPage).open();
    await expect(new LoginPage(signedOutPage).heading).toBeVisible();
  } finally {
    await Promise.all([restored.close(), anonymous.close()]);
  }
});
