import type { Page } from '@playwright/test';
import type { InvoiceInput, TaxCode } from '../../demo/contracts';

export class InvoiceForm {
  constructor(private readonly page: Page) {}

  private get region() {
    return this.page.getByRole('region', { name: 'Create invoice' });
  }

  private get form() {
    return this.region.getByRole('form', { name: 'Invoice details' });
  }

  private get subtotal() {
    return this.form.getByLabel('Subtotal (USD)');
  }

  get taxCode() {
    return this.form.getByLabel('Tax code');
  }

  get feedback() {
    return this.form.getByRole('status');
  }

  get error() {
    return this.form.getByRole('alert');
  }

  get appliedRate() {
    return this.region.getByRole('status').filter({ hasText: /^Applied / });
  }

  async enterDetails(input: Pick<InvoiceInput, 'reference' | 'customer' | 'subtotal'>): Promise<void> {
    await this.form.getByLabel('Invoice reference').fill(input.reference);
    await this.form.getByLabel('Customer').fill(input.customer);
    await this.subtotal.fill(input.subtotal);
  }

  async submit(): Promise<void> {
    await this.form.getByRole('button', { name: 'Save invoice' }).click();
  }

  async create(input: InvoiceInput): Promise<void> {
    await this.enterDetails(input);
    await this.taxCode.selectOption(input.taxCode);
    await this.submit();
  }

  async submitWithEnter(): Promise<void> {
    await this.subtotal.press('Enter');
  }

  async chooseRateInFrame(code: TaxCode): Promise<void> {
    await this.region.getByText('Browse tax rates', { exact: true }).click();
    const guide = this.region.frameLocator('iframe[title="Tax rate guide"]');
    const name = code === 'ZERO' ? 'Use zero-rated (0%)' : 'Use standard (7.5%)';
    await guide.getByRole('button', { name, exact: true }).click();
  }
}
