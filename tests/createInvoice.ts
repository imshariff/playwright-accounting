import { expect, type APIRequestContext } from '@playwright/test';
import type { InvoiceInput, Invoice } from '../demo/contracts';

// Only for setup. When testing a rejected invoice, call post directly as in 04-05.
export async function createInvoice(client: APIRequestContext, invoice: InvoiceInput): Promise<Invoice> {
  const response = await client.post('/api/invoices', { data: invoice });
  expect(response.status(), `Create invoice ${invoice.reference}`).toBe(201);
  return response.json();
}
