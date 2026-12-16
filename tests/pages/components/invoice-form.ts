import type { FrameLocator, Locator, Page } from '@playwright/test';
import type { InvoiceInput, TaxCode } from '../../../demo/contracts';

// TypeScript picks only the three text fields. Each test chooses how to set the tax code.
type InvoiceFields = Pick<InvoiceInput, 'reference' | 'customer' | 'subtotal'>;

export class InvoiceForm {
  readonly reference: Locator;
  readonly subtotal: Locator;
  readonly taxCode: Locator;
  readonly saveButton: Locator;
  readonly message: Locator;
  readonly error: Locator;
  readonly taxRateMessage: Locator;

  private readonly customer: Locator;
  private readonly browseRatesButton: Locator;
  private readonly taxRateFrame: FrameLocator;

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
    this.taxRateMessage = section.getByRole('status').filter({ hasText: /^Applied / });

    this.browseRatesButton = section.getByText('Browse tax rates', { exact: true });
    this.taxRateFrame = section.frameLocator('iframe[title="Tax rate guide"]');
  }

  // Our action groups three Playwright fill() calls. Set a breakpoint on the first one.
  async fillInvoiceFields(input: InvoiceFields): Promise<void> {
    await this.reference.fill(input.reference);
    await this.customer.fill(input.customer);
    await this.subtotal.fill(input.subtotal);
  }

  async selectTaxRateInFrame(code: TaxCode): Promise<void> {
    await this.browseRatesButton.click();
    const buttonName = code === 'ZERO' ? 'Use zero-rated (0%)' : 'Use standard (7.5%)';
    // The picker lives in a separate document, so scope the click to its frame.
    await this.taxRateFrame.getByRole('button', { name: buttonName, exact: true }).click();
  }
}
