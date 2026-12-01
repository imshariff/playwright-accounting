import type { Locator, Page } from '@playwright/test';
import { DocumentsPanel } from './workspace/documents-panel';
import { InvoiceForm } from './workspace/invoice-form';
import { InvoiceLedger } from './workspace/invoice-ledger';
import { ReconciliationPanel } from './workspace/reconciliation-panel';
import { TaxPanel } from './workspace/tax-panel';

export class WorkspacePage {
  readonly heading: Locator;
  readonly signOutButton: Locator;
  readonly invoiceForm: InvoiceForm;
  readonly ledger: InvoiceLedger;
  readonly documents: DocumentsPanel;
  readonly reconciliation: ReconciliationPanel;
  readonly tax: TaxPanel;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Accounting workspace' });
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });

    // Each component scopes its own locators on this test's page.
    this.invoiceForm = new InvoiceForm(page);
    this.ledger = new InvoiceLedger(page);
    this.documents = new DocumentsPanel(page);
    this.reconciliation = new ReconciliationPanel(page);
    this.tax = new TaxPanel(page);
  }

  async open(): Promise<void> {
    await this.page.goto('/workspace');
  }
}
