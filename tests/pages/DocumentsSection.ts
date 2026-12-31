import type { Download, Locator, Page } from '@playwright/test';

export class DocumentsSection {
  private readonly page: Page;
  readonly importMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.importMessage = page.getByRole('region', { name: 'CSV documents' }).getByRole('status');
  }

  async importInvoices(filePath: string): Promise<void> {
    await this.page.getByLabel('Invoice CSV').setInputFiles(filePath);
    await this.page.getByRole('button', { name: 'Import invoices' }).click();
  }

  async downloadInvoices(): Promise<Download> {
    // Start listening before clicking the download link.
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.page.getByRole('link', { name: 'Download invoice CSV' }).click(),
    ]);
    return download;
  }
}
