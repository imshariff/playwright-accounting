export type TaxCode = 'STANDARD' | 'ZERO';
export type InvoiceStatus = 'Open' | 'Paid' | 'Reconciled';

export interface Credentials {
  email: string;
  password: string;
}

export interface InvoiceInput {
  reference: string;
  customer: string;
  subtotal: string; // A decimal amount from the form or CSV.
  taxCode: TaxCode;
}

export interface Invoice {
  reference: string;
  customer: string;
  subtotalCents: number;
  taxCode: TaxCode;
  taxCents: number;
  totalCents: number;
  status: InvoiceStatus;
}

export interface TaxSummary {
  invoiceCount: number;
  taxableSubtotalCents: number;
  taxDueCents: number;
  totalCents: number;
}

// Only a ready job includes a report. Checking status narrows the TypeScript type.
export type TaxJob =
  | { id: string; status: 'pending' }
  | { id: string; status: 'ready'; report: TaxSummary };

export const demoCredentials: Credentials = {
  email: 'analyst@example.test',
  password: 'ledger-lab-demo',
};
