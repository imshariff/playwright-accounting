import type { FrameLocator, Locator, Page } from '@playwright/test';
import type { InvoiceInput, TaxCode } from '../../../demo/contracts';

export class InvoiceForm {
  readonly reference: Locator;
  readonly subtotal: Locator;
  readonly taxCode: Locator;
  readonly saveButton: Locator;
  readonly message: Locator;
  readonly error: Locator;
  readonly rateAppliedMessage: Locator;

  private readonly customer: Locator;
  private readonly browseRates: Locator;
  private readonly rateGuide: FrameLocator;

  constructor(page: Page) {
    const section = page.getByRole('region', { name: 'Create invoice' });
    const form = section.getByRole('form', { name: 'Invoice details' });

    this.reference = form.getByLabel('Invoice reference');
    this.customer = form.getByLabel('Customer');
    this.subtotal = form.getByLabel('Subtotal (USD)');
    this.taxCode = form.getByLabel('Tax code');
    this.saveButton = form.getByRole('button', { name: 'Save invoice' });
    this.message = form.getByRole('status');
    this.error = form.getByRole('alert');
    this.rateAppliedMessage = section.getByRole('status').filter({ hasText: /^Applied / });

    this.browseRates = section.getByText('Browse tax rates', { exact: true });
    this.rateGuide = section.frameLocator('iframe[title="Tax rate guide"]');
  }

  // Pick keeps the three fields this method needs. Await each fill before moving to the next field.
  async fillInvoiceFields(input: Pick<InvoiceInput, 'reference' | 'customer' | 'subtotal'>): Promise<void> {
    await this.reference.fill(input.reference);
    await this.customer.fill(input.customer);
    await this.subtotal.fill(input.subtotal);
  }

  async chooseTaxRateInFrame(code: TaxCode): Promise<void> {
    await this.browseRates.click();
    const buttonName = code === 'ZERO' ? 'Use zero-rated (0%)' : 'Use standard (7.5%)';
    // The picker lives in a separate document, so scope the click to its frame.
    await this.rateGuide.getByRole('button', { name: buttonName, exact: true }).click();
  }
}
