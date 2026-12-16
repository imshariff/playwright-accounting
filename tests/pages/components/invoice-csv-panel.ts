import type { Locator, Page } from '@playwright/test';

export class InvoiceCsvPanel {
  readonly csvFileInput: Locator;
  readonly importButton: Locator;
  readonly downloadCsvLink: Locator;
  readonly message: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    const section = page.getByRole('region', { name: 'CSV documents' });
    this.csvFileInput = section.getByLabel('Invoice CSV');
    this.importButton = section.getByRole('button', { name: 'Import invoices' });
    this.downloadCsvLink = section.getByRole('link', { name: 'Download invoice CSV' });
    this.message = section.getByRole('status');
    this.error = section.getByRole('alert');
  }
}
