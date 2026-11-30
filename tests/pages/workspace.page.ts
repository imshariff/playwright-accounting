import type { Page } from '@playwright/test';
import { DocumentsPanel } from './documents-panel';
import { InvoiceForm } from './invoice-form';
import { LedgerTable } from './ledger-table';
import { ReconciliationPanel } from './reconciliation-panel';
import { TaxPanel } from './tax-panel';

export class WorkspacePage {
  readonly invoices: InvoiceForm;
  readonly ledger: LedgerTable;
  readonly documents: DocumentsPanel;
  readonly reconciliation: ReconciliationPanel;
  readonly tax: TaxPanel;

  constructor(readonly page: Page) {
    this.invoices = new InvoiceForm(page);
    this.ledger = new LedgerTable(page);
    this.documents = new DocumentsPanel(page);
    this.reconciliation = new ReconciliationPanel(page);
    this.tax = new TaxPanel(page);
  }

  get heading() {
    return this.page.getByRole('heading', { name: 'Accounting workspace' });
  }

  async open(): Promise<void> {
    await this.page.goto('/workspace');
  }

  async signOut(): Promise<void> {
    await this.page.getByRole('button', { name: 'Sign out' }).click();
  }
}
