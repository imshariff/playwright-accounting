import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { InvoiceInput } from '../../demo/contracts';

export function invoice(overrides: Partial<InvoiceInput> = {}): InvoiceInput {
  return {
    reference: `INV-${randomUUID().slice(0, 12).toUpperCase()}`,
    customer: 'Northwind Studio',
    subtotal: '125.00',
    taxCode: 'STANDARD',
    ...overrides,
  };
}

export const csvFixtures = {
  invoices: join(__dirname, 'files', 'invoices.csv'),
  invalid: join(__dirname, 'files', 'invalid-invoices.csv'),
};

type TaxCase = {
  name: string;
  input: Pick<InvoiceInput, 'subtotal' | 'taxCode'>;
  taxCents: number;
  totalCents: number;
};

export const taxCases: TaxCase[] = [
  { name: 'standard tax', input: { subtotal: '125.00', taxCode: 'STANDARD' }, taxCents: 938, totalCents: 13_438 },
  { name: 'half cent rounds up', input: { subtotal: '0.20', taxCode: 'STANDARD' }, taxCents: 2, totalCents: 22 },
  { name: 'below half a cent rounds down', input: { subtotal: '0.06', taxCode: 'STANDARD' }, taxCents: 0, totalCents: 6 },
  { name: 'zero-rated invoice', input: { subtotal: '75.00', taxCode: 'ZERO' }, taxCents: 0, totalCents: 7_500 },
];
