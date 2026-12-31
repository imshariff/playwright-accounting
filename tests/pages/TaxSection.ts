import type { Locator, Page } from '@playwright/test';

// These controls live on the invoice workspace, beside the form.
export class TaxSection {
  private readonly page: Page;
  readonly policy: Locator;
  private readonly policyButton: Locator;
  readonly reportMessage: Locator;
  readonly reportError: Locator;
  readonly taxDue: Locator;
  readonly total: Locator;

  constructor(page: Page) {
    this.page = page;
    this.policyButton = page.getByRole('button', { name: 'Calculation policy' });
    this.policy = page.getByText('Sales tax is rounded to the nearest cent per invoice.');
    const report = page.getByRole('region', { name: 'Sales-tax report' });
    this.reportMessage = report.getByRole('status');
    this.reportError = report.getByRole('alert');
    this.taxDue = report.locator('#tax-due');
    this.total = report.locator('#tax-total');
  }

  async chooseZeroTax(): Promise<void> {
    await this.page.getByText('Browse tax rates').click();
    const guide = this.page.frameLocator('iframe[title="Tax rate guide"]');
    await guide.getByRole('button', { name: 'Use zero-rated (0%)' }).click();
  }

  async togglePolicy(): Promise<void> {
    // Playwright role locators can enter an open shadow root.
    await this.policyButton.click();
  }

  async generateReport(): Promise<void> {
    await this.page.getByRole('button', { name: 'Generate tax report' }).click();
  }
}
