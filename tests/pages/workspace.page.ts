import type { Locator, Page } from '@playwright/test';
import { DocumentsPanel } from './workspace/documents-panel';
import { InvoiceForm } from './workspace/invoice-form';
import { InvoiceTable } from './workspace/invoice-table';
import { PaymentMatchingPanel } from './workspace/payment-matching-panel';
import { TaxPanel } from './workspace/tax-panel';

export class WorkspacePage {
  readonly heading: Locator;
  readonly signOutButton: Locator;
  readonly invoiceForm: InvoiceForm;
  readonly invoiceTable: InvoiceTable;
  readonly documents: DocumentsPanel;
  readonly paymentMatching: PaymentMatchingPanel;
  readonly tax: TaxPanel;

  // The constructor runs for each new WorkspacePage. All panels use the same browser tab.
  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Accounting workspace' });
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });

    // Each component scopes its own locators on this test's page.
    this.invoiceForm = new InvoiceForm(page);
    this.invoiceTable = new InvoiceTable(page);
    this.documents = new DocumentsPanel(page);
    this.paymentMatching = new PaymentMatchingPanel(page);
    this.tax = new TaxPanel(page);
  }

  // Promise<void> means callers await navigation and receive no value back.
  async open(): Promise<void> {
    await this.page.goto('/workspace');
  }
}
