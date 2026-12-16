import type { Locator, Page } from '@playwright/test';

export class TaxPanel {
  readonly generateReportButton: Locator;
  readonly message: Locator;
  readonly error: Locator;
  readonly taxDue: Locator;
  readonly invoiceTotal: Locator;
  readonly policyButton: Locator;
  readonly policyText: Locator;

  constructor(page: Page) {
    const section = page.getByRole('region', { name: 'Sales-tax report' });
    this.generateReportButton = section.getByRole('button', { name: 'Generate tax report' });
    this.message = section.getByRole('status');
    this.error = section.getByRole('alert');
    this.taxDue = section.locator('#tax-due');
    this.invoiceTotal = section.locator('#tax-total');

    // Playwright role and text locators reach into this component's open shadow root.
    this.policyButton = section.getByRole('button', { name: 'Calculation policy' });
    this.policyText = section.getByText('Sales tax is rounded to the nearest cent per invoice.');
  }
}
