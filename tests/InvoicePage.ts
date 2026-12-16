import type { Locator, Page } from '@playwright/test';

// These are the three text fields. Tests choose the tax rate separately.
type InvoiceFields = {
  reference: string;
  customer: string;
  subtotal: string;
};

export class InvoicePage {
  private readonly page: Page;
  readonly reference: Locator;
  readonly customer: Locator;
  readonly subtotal: Locator;
  readonly taxCode: Locator;
  readonly saveButton: Locator;
  readonly message: Locator;
  readonly error: Locator;

  // new InvoicePage(page) saves the tab and locators. No browser action runs yet.
  constructor(page: Page) {
    this.page = page;
    const form = page.getByRole('form', { name: 'Invoice details' });
    this.reference = form.getByLabel('Invoice reference');
    this.customer = form.getByLabel('Customer');
    this.subtotal = form.getByLabel('Subtotal (USD)');
    this.taxCode = form.getByLabel('Tax code');
    this.saveButton = form.getByRole('button', { name: 'Save invoice' });
    this.message = form.getByRole('status');
    this.error = form.getByRole('alert');
  }

  async open(): Promise<void> {
    await this.page.goto('/workspace');
  }

  // Our method. Each fill below is a Playwright action.
  async fillInvoice(invoice: InvoiceFields): Promise<void> {
    await this.reference.fill(invoice.reference);
    await this.customer.fill(invoice.customer);
    await this.subtotal.fill(invoice.subtotal);
  }

  // The app gives each row a unique test ID, e.g. invoice-INV-101.
  getRow(reference: string): Locator {
    return this.page.getByTestId(`invoice-${reference}`);
  }
}
