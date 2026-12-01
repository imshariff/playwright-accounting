import type { Locator, Page } from '@playwright/test';

export class InvoiceLedger {
  readonly summary: Locator;
  readonly searchInput: Locator;
  readonly includeSettled: Locator;
  readonly settledLabel: Locator;
  readonly filterHint: Locator;

  private readonly section: Locator;

  constructor(private readonly page: Page) {
    this.section = page.getByRole('region', { name: 'Invoice ledger' });
    this.summary = this.section.getByRole('status');
    this.searchInput = this.section.getByRole('searchbox', { name: 'Search invoices' });
    this.includeSettled = this.section.getByRole('checkbox', { name: 'Include settled invoices' });
    this.settledLabel = this.section.getByText('Include settled invoices', { exact: true });
    this.filterHint = this.section.getByRole('tooltip');
  }

  row(reference: string): Locator {
    // Match the exact reference cell so a similarly named invoice cannot select the wrong row.
    const referenceCell = this.page.getByRole('cell', { name: reference, exact: true });
    return this.section.getByRole('row').filter({ has: referenceCell });
  }

  previewLink(reference: string): Locator {
    return this.row(reference).getByRole('link', { name: 'Preview', exact: true });
  }

  async recordPayment(reference: string, decision: 'accept' | 'dismiss'): Promise<{ type: string; message: string }> {
    const button = this.row(reference).getByRole('button', { name: 'Record payment' });

    // Register and resolve the dialog before awaiting the click, which waits for the dialog to close.
    const handleDialog = this.page.waitForEvent('dialog').then(async (dialog) => {
      const prompt = { type: dialog.type(), message: dialog.message() };
      if (decision === 'accept') {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
      return prompt;
    });

    const [prompt] = await Promise.all([handleDialog, button.click()]);
    return prompt;
  }
}
