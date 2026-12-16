import type { Locator, Page } from '@playwright/test';
import { InvoiceCsvPanel } from './components/invoice-csv-panel';
import { InvoiceForm } from './components/invoice-form';
import { InvoiceTable } from './components/invoice-table';
import { PaymentMatchingPanel } from './components/payment-matching-panel';
import { TaxPanel } from './components/tax-panel';

export class WorkspacePage {
  readonly heading: Locator;
  readonly signOutButton: Locator;
  readonly invoiceForm: InvoiceForm;
  readonly invoiceTable: InvoiceTable;
  readonly invoiceCsv: InvoiceCsvPanel;
  readonly paymentMatching: PaymentMatchingPanel;
  readonly tax: TaxPanel;

  private readonly page: Page;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Accounting workspace' });
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });

    // All five sections use the same tab. Creating them does not open the workspace.
    this.invoiceForm = new InvoiceForm(page);
    this.invoiceTable = new InvoiceTable(page);
    this.invoiceCsv = new InvoiceCsvPanel(page);
    this.paymentMatching = new PaymentMatchingPanel(page);
    this.tax = new TaxPanel(page);
  }

  // Promise<void> means callers await navigation and receive no value back.
  async open(): Promise<void> {
    await this.page.goto('/workspace');
  }
}
