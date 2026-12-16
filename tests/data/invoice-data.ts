import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { InvoiceInput } from '../../demo/contracts';

// Each call returns fresh invoice data. Tests override only the fields important to the scenario.
export function buildInvoiceData(overrides: Partial<InvoiceInput> = {}): InvoiceInput {
  return {
    reference: `INV-${randomUUID().slice(0, 12).toUpperCase()}`,
    customer: 'Northwind Studio',
    subtotal: '125.00',
    taxCode: 'STANDARD',
    // Last value wins. A supplied subtotal replaces '125.00'.
    ...overrides,
  };
}

export const csvFiles = {
  validCsv: join(__dirname, 'files', 'invoices.csv'),
  invalidCsv: join(__dirname, 'files', 'invalid-invoices.csv'),
};

type TaxCase = {
  name: string;
  input: Pick<InvoiceInput, 'subtotal' | 'taxCode'>;
  expected: { subtotalCents: number; taxCents: number; totalCents: number };
};

// The expected cents are secondInvoice examples so the test can catch mistakes in the app calculation.
export const taxCases: TaxCase[] = [
  {
    name: 'a standard invoice',
    input: { subtotal: '125.00', taxCode: 'STANDARD' },
    expected: { subtotalCents: 12_500, taxCents: 938, totalCents: 13_438 },
  },
  {
    name: 'an invoice with 1.5 cents of tax before rounding',
    input: { subtotal: '0.20', taxCode: 'STANDARD' },
    expected: { subtotalCents: 20, taxCents: 2, totalCents: 22 },
  },
  {
    name: 'an invoice with less than half a cent of tax',
    input: { subtotal: '0.06', taxCode: 'STANDARD' },
    expected: { subtotalCents: 6, taxCents: 0, totalCents: 6 },
  },
  {
    name: 'a zero-rated invoice',
    input: { subtotal: '75.00', taxCode: 'ZERO' },
    expected: { subtotalCents: 7_500, taxCents: 0, totalCents: 7_500 },
  },
];
