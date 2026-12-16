import type { Locator, Page } from '@playwright/test';

export class PaymentMatchingPanel {
  readonly matchedPayments: Locator;
  readonly message: Locator;

  private readonly unmatchedPayments: Locator;

  constructor(private readonly page: Page) {
    const section = page.getByRole('region', { name: 'Payment reconciliation' });
    this.unmatchedPayments = section.getByRole('group', { name: 'Unmatched payments' });
    this.matchedPayments = section.getByRole('group', { name: 'Matched payments', exact: true });
    this.message = section.getByRole('status');
  }

  getUnmatchedPayment(reference: string): Locator {
    const button = this.page.getByRole('button', { name: `Match ${reference}`, exact: true });
    return this.unmatchedPayments.getByRole('listitem').filter({ has: button });
  }

  getMatchButton(reference: string): Locator {
    return this.getUnmatchedPayment(reference).getByRole('button');
  }

  getMatchedPayment(reference: string): Locator {
    return this.matchedPayments.getByText(reference, { exact: true });
  }
}
