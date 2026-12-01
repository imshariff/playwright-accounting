import type { Locator, Page } from '@playwright/test';

export class ReconciliationPanel {
  readonly matchedGroup: Locator;
  readonly message: Locator;

  private readonly unmatchedGroup: Locator;

  constructor(private readonly page: Page) {
    const section = page.getByRole('region', { name: 'Payment reconciliation' });
    this.unmatchedGroup = section.getByRole('group', { name: 'Unmatched payments' });
    this.matchedGroup = section.getByRole('group', { name: 'Matched payments', exact: true });
    this.message = section.getByRole('status');
  }

  unmatchedPayment(reference: string): Locator {
    const button = this.page.getByRole('button', { name: `Match ${reference}`, exact: true });
    return this.unmatchedGroup.getByRole('listitem').filter({ has: button });
  }

  matchButton(reference: string): Locator {
    return this.unmatchedPayment(reference).getByRole('button');
  }

  matchedPayment(reference: string): Locator {
    return this.matchedGroup.getByText(reference, { exact: true });
  }
}
