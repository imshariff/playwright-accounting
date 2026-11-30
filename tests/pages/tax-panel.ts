import type { Page } from '@playwright/test';

export class TaxPanel {
  constructor(private readonly page: Page) {}

  private get region() {
    return this.page.getByRole('region', { name: 'Sales-tax report' });
  }

  get feedback() {
    return this.region.getByRole('status');
  }

  get error() {
    return this.region.getByRole('alert');
  }

  get taxDue() {
    return this.region.locator('#tax-due');
  }

  get grandTotal() {
    return this.region.locator('#tax-total');
  }

  get policyButton() {
    return this.region.getByRole('button', { name: 'Calculation policy' });
  }

  get policyText() {
    return this.region.getByText('Sales tax is rounded to the nearest cent per invoice.');
  }

  async generate(): Promise<void> {
    await this.region.getByRole('button', { name: 'Generate tax report' }).click();
  }
}
