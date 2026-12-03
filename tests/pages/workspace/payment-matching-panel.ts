import type { Locator, Page } from '@playwright/test';

export class PaymentMatchingPanel {
  readonly matchedPayments: Locator;
  readonly message: Locator;

  private readonly paymentsToMatch: Locator;

  constructor(private readonly page: Page) {
    const section = page.getByRole('region', { name: 'Payment reconciliation' });
    this.paymentsToMatch = section.getByRole('group', { name: 'Unmatched payments' });
    this.matchedPayments = section.getByRole('group', { name: 'Matched payments', exact: true });
    this.message = section.getByRole('status');
  }

  paymentToMatch(reference: string): Locator {
    const button = this.page.getByRole('button', { name: `Match ${reference}`, exact: true });
    return this.paymentsToMatch.getByRole('listitem').filter({ has: button });
  }

  matchPaymentButton(reference: string): Locator {
    return this.paymentToMatch(reference).getByRole('button');
  }

  matchedPayment(reference: string): Locator {
    return this.matchedPayments.getByText(reference, { exact: true });
  }
}
