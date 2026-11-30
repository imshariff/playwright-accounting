import type { Page } from '@playwright/test';
import { PreviewPage } from './preview.page';

export class LedgerTable {
  constructor(private readonly page: Page) {}

  private get region() {
    return this.page.getByRole('region', { name: 'Invoice ledger' });
  }

  get count() {
    return this.region.getByRole('status');
  }

  get settledFilter() {
    return this.region.getByRole('checkbox', { name: 'Include settled invoices' });
  }

  get filterHint() {
    return this.region.getByRole('tooltip');
  }

  row(reference: string) {
    return this.region.getByRole('row').filter({
      has: this.page.getByRole('cell', { name: reference, exact: true }),
    });
  }

  async search(query: string): Promise<void> {
    await this.region.getByRole('searchbox', { name: 'Search invoices' }).fill(query);
  }

  async showFilterHint(): Promise<void> {
    await this.region.getByText('Include settled invoices', { exact: true }).hover();
  }

  async recordPayment(reference: string, decision: 'accept' | 'dismiss' = 'accept') {
    const button = this.row(reference).getByRole('button', { name: 'Record payment' });
    const confirmation = this.page.waitForEvent('dialog').then(async (dialog) => {
      const details = { type: dialog.type(), message: dialog.message() };
      if (decision === 'accept') await dialog.accept();
      else await dialog.dismiss();
      return details;
    });
    const [details] = await Promise.all([confirmation, button.click()]);
    return details;
  }

  async openPreview(reference: string): Promise<PreviewPage> {
    const link = this.row(reference).getByRole('link', { name: 'Preview' });
    const [preview] = await Promise.all([
      this.page.context().waitForEvent('page'),
      link.click(),
    ]);
    return new PreviewPage(preview);
  }
}
