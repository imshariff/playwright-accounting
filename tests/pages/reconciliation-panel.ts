import type { Page } from '@playwright/test';

export class ReconciliationPanel {
  constructor(private readonly page: Page) {}

  private get region() {
    return this.page.getByRole('region', { name: 'Payment reconciliation' });
  }

  private get unmatched() {
    return this.region.getByRole('group', { name: 'Unmatched payments' });
  }

  private get matched() {
    return this.region.getByRole('group', { name: 'Matched payments', exact: true });
  }

  get feedback() {
    return this.region.getByRole('status');
  }

  unmatchedPayment(reference: string) {
    return this.unmatched.getByRole('listitem').filter({ hasText: reference });
  }

  matchedPayment(reference: string) {
    return this.matched.getByRole('listitem').filter({ hasText: reference });
  }

  async matchByDrag(reference: string): Promise<void> {
    await this.unmatchedPayment(reference).dragTo(this.matched, { sourcePosition: { x: 8, y: 8 } });
  }

  async matchWithKeyboard(reference: string): Promise<void> {
    await this.unmatched.getByRole('button', { name: `Match ${reference}`, exact: true }).press('Enter');
  }
}
