import type { Download, Page } from '@playwright/test';

export class DocumentsPanel {
  constructor(private readonly page: Page) {}

  private get region() {
    return this.page.getByRole('region', { name: 'CSV documents' });
  }

  get feedback() {
    return this.region.getByRole('status');
  }

  get error() {
    return this.region.getByRole('alert');
  }

  async importFile(path: string): Promise<void> {
    await this.region.getByLabel('Invoice CSV').setInputFiles(path);
    await this.region.getByRole('button', { name: 'Import invoices' }).click();
  }

  async download(): Promise<Download> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.region.getByRole('link', { name: 'Download invoice CSV' }).click(),
    ]);
    return download;
  }
}
