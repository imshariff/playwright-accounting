import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { InvoiceInput } from '../../demo/contracts';

// Each call returns a fresh draft. Tests override only the fields important to the scenario.
export function invoiceDraft(overrides: Partial<InvoiceInput> = {}): InvoiceInput {
  return {
    reference: `INV-${randomUUID().slice(0, 12).toUpperCase()}`,
    customer: 'Northwind Studio',
    subtotal: '125.00',
    taxCode: 'STANDARD',
    ...overrides,
  };
}

export const csvFiles = {
  validImport: join(__dirname, 'files', 'invoices.csv'),
  invalidImport: join(__dirname, 'files', 'invalid-invoices.csv'),
};

type TaxCase = {
  name: string;
  input: Pick<InvoiceInput, 'subtotal' | 'taxCode'>;
  expected: { subtotalCents: number; taxCents: number; totalCents: number };
};

// The expected cents are independent examples so a bug in the app's calculation cannot change the oracle.
export const taxCases: TaxCase[] = [
  {
    name: 'a standard invoice',
    input: { subtotal: '125.00', taxCode: 'STANDARD' },
    expected: { subtotalCents: 12_500, taxCents: 938, totalCents: 13_438 },
  },
  {
    name: 'tax of exactly half a cent',
    input: { subtotal: '0.20', taxCode: 'STANDARD' },
    expected: { subtotalCents: 20, taxCents: 2, totalCents: 22 },
  },
  {
    name: 'tax with a fraction below half a cent',
    input: { subtotal: '0.06', taxCode: 'STANDARD' },
    expected: { subtotalCents: 6, taxCents: 0, totalCents: 6 },
  },
  {
    name: 'a zero-rated invoice',
    input: { subtotal: '75.00', taxCode: 'ZERO' },
    expected: { subtotalCents: 7_500, taxCents: 0, totalCents: 7_500 },
  },
];
