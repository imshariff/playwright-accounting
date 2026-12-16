import type { Locator, Page } from '@playwright/test';

export class InvoiceTable {
  readonly invoiceCount: Locator;
  readonly searchInput: Locator;
  readonly includeSettledCheckbox: Locator;
  readonly includeSettledLabel: Locator;
  readonly includeSettledTooltip: Locator;

  private readonly section: Locator;

  constructor(private readonly page: Page) {
    this.section = page.getByRole('region', { name: 'Invoice ledger' });
    this.invoiceCount = this.section.getByRole('status');
    this.searchInput = this.section.getByRole('searchbox', { name: 'Search invoices' });
    this.includeSettledCheckbox = this.section.getByRole('checkbox', { name: 'Include settled invoices' });
    this.includeSettledLabel = this.section.getByText('Include settled invoices', { exact: true });
    this.includeSettledTooltip = this.section.getByRole('tooltip');
  }

  getInvoiceRow(reference: string): Locator {
    // A customer can have the same name as a reference. Only the first column identifies an invoice.
    const referenceCell = this.page.getByRole('cell', { name: reference, exact: true })
      .and(this.page.locator('td:first-child'));
    return this.section.getByRole('row').filter({ has: referenceCell });
  }

  getPreviewLink(reference: string): Locator {
    return this.getInvoiceRow(reference).getByRole('link', { name: 'Preview', exact: true });
  }

  async respondToPaymentConfirmation(reference: string, decision: 'accept' | 'dismiss'): Promise<{ type: string; message: string }> {
    const button = this.getInvoiceRow(reference).getByRole('button', { name: 'Record payment' });

    // Start listening first. The then callback answers the dialog as soon as it appears.
    const dialogReply = this.page.waitForEvent('dialog').then(async (dialog) => {
      const dialogDetails = { type: dialog.type(), message: dialog.message() };
      if (decision === 'accept') {
        await dialog.accept();
      } else {
        await dialog.dismiss();
      }
      return dialogDetails;
    });

    // Promise.all waits for the dialog handler and click. The first result contains the question shown to the user.
    const [dialogDetails] = await Promise.all([dialogReply, button.click()]);
    return dialogDetails;
  }
}
