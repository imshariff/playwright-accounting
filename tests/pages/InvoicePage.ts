import type { Locator, Page, Response } from '@playwright/test';
import type { InvoiceInput } from '../../demo/contracts';

export class InvoicePage {
  private readonly page: Page;
  private readonly reference: Locator;
  readonly customer: Locator;
  readonly subtotal: Locator;
  readonly taxCode: Locator;
  private readonly saveButton: Locator;
  readonly heading: Locator;
  readonly message: Locator;
  readonly error: Locator;
  readonly invoiceCount: Locator;
  private readonly searchBox: Locator;
  private readonly includeSettled: Locator;
  private readonly unmatched: Locator;
  private readonly matched: Locator;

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
    this.heading = page.getByRole('heading', { name: 'Accounting workspace' });
    this.invoiceCount = page.locator('#ledger-status');
    this.searchBox = page.getByLabel('Search invoices');
    this.includeSettled = page.getByLabel('Include settled invoices');
    this.unmatched = page.getByRole('group', { name: 'Unmatched payments' });
    this.matched = page.getByRole('group', { name: 'Matched payments', exact: true });
  }

  // Navigation and form actions (lessons 01–05)
  async open(): Promise<void> {
    await this.page.goto('/workspace');
  }

  async signOut(): Promise<void> {
    await this.page.getByRole('button', { name: 'Sign out' }).click();
  }

  async enterInvoice(invoice: InvoiceInput): Promise<void> {
    await this.reference.fill(invoice.reference);
    await this.customer.fill(invoice.customer);
    await this.subtotal.fill(invoice.subtotal);
    await this.taxCode.selectOption(invoice.taxCode);
  }

  async saveInvoice(): Promise<void> {
    await this.saveButton.click();
  }

  async changeReference(reference: string): Promise<void> {
    await this.reference.fill(reference);
  }

  // Lesson 05: listen BEFORE clicking Save. GET /api/invoices also happens.
  async saveAndGetResponse(): Promise<Response> {
    const [response] = await Promise.all([
      this.page.waitForResponse(response =>
        response.url().endsWith('/api/invoices') && response.request().method() === 'POST'
      ),
      this.saveInvoice(),
    ]);
    return response;
  }

  // Table lookups return live locators synchronously. Tests decide what to expect.
  invoiceRow(reference: string): Locator {
    return this.page.getByTestId(`invoice-${reference}`);
  }

  invoiceTax(reference: string): Locator {
    return this.invoiceRow(reference).getByRole('cell').nth(3); // fourth column
  }

  invoiceTotal(reference: string): Locator {
    return this.invoiceRow(reference).getByRole('cell').nth(4);
  }

  invoiceStatus(reference: string): Locator {
    return this.invoiceRow(reference).getByRole('cell').nth(5);
  }

  async searchInvoices(text: string): Promise<void> {
    await this.searchBox.fill(text);
  }

  // Payment and matching (lesson 07)
  async showPaidInvoices(): Promise<void> {
    await this.includeSettled.check();
  }

  async recordPayment(reference: string): Promise<void> {
    // A native confirmation blocks the click until it is accepted.
    this.page.once('dialog', async dialog => {
      await dialog.accept();
    });
    await this.invoiceRow(reference).getByRole('button', { name: 'Record payment' }).click();
  }

  async matchPayment(reference: string): Promise<void> {
    const card = this.unmatched.getByRole('listitem').filter({ hasText: reference });
    // Start from the card, away from the button inside it.
    await card.dragTo(this.matched, { sourcePosition: { x: 8, y: 8 } });
  }

  matchedPayment(reference: string): Locator {
    return this.matched.getByText(reference, { exact: true });
  }

  // Lesson 12: the preview opens in a new browser tab.
  async openPreview(reference: string): Promise<Page> {
    const [preview] = await Promise.all([
      this.page.waitForEvent('popup'),
      this.invoiceRow(reference).getByRole('link', { name: 'Preview' }).click(),
    ]);
    return preview;
  }
}
