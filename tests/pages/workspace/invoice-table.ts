import type { Locator, Page } from '@playwright/test';

export class InvoiceTable {
  readonly invoiceCount: Locator;
  readonly searchInput: Locator;
  readonly paidOrMatchedCheckbox: Locator;
  readonly paidOrMatchedLabel: Locator;
  readonly paidOrMatchedTooltip: Locator;

  private readonly section: Locator;

  constructor(private readonly page: Page) {
    this.section = page.getByRole('region', { name: 'Invoice ledger' });
    this.invoiceCount = this.section.getByRole('status');
    this.searchInput = this.section.getByRole('searchbox', { name: 'Search invoices' });
    this.paidOrMatchedCheckbox = this.section.getByRole('checkbox', { name: 'Include settled invoices' });
    this.paidOrMatchedLabel = this.section.getByText('Include settled invoices', { exact: true });
    this.paidOrMatchedTooltip = this.section.getByRole('tooltip');
  }

  invoiceRow(reference: string): Locator {
    // Match the exact reference cell so a similarly named invoice cannot select the wrong row.
    const referenceCell = this.page.getByRole('cell', { name: reference, exact: true });
    return this.section.getByRole('row').filter({ has: referenceCell });
  }

  previewLink(reference: string): Locator {
    return this.invoiceRow(reference).getByRole('link', { name: 'Preview', exact: true });
  }

  async answerPaymentDialog(reference: string, decision: 'accept' | 'dismiss'): Promise<{ type: string; message: string }> {
    const button = this.invoiceRow(reference).getByRole('button', { name: 'Record payment' });

    // Start listening first. The then callback answers the dialog as soon as it appears.
    const handleDialog = this.page.waitForEvent('dialog').then(async (dialog) => {
      const prompt = { type: dialog.type(), message: dialog.message() };
      if (decision === 'accept') {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
      return prompt;
    });

    // Promise.all waits for the dialog handler and click. [prompt] keeps the first result.
    const [prompt] = await Promise.all([handleDialog, button.click()]);
    return prompt;
  }
}
