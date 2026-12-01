import type { Locator, Page } from '@playwright/test';

export class DocumentsPanel {
  readonly fileInput: Locator;
  readonly importButton: Locator;
  readonly downloadLink: Locator;
  readonly message: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    const section = page.getByRole('region', { name: 'CSV documents' });
    this.fileInput = section.getByLabel('Invoice CSV');
    this.importButton = section.getByRole('button', { name: 'Import invoices' });
    this.downloadLink = section.getByRole('link', { name: 'Download invoice CSV' });
    this.message = section.getByRole('status');
    this.error = section.getByRole('alert');
  }
}
