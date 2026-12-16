import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { Credentials, Invoice, InvoiceInput } from '../../demo/contracts';

// Return the raw HTTP response so each test can assert the status, headers, and body it needs.
export class AccountingApi {
  constructor(private readonly request: APIRequestContext) {}

  signIn(credentials: Credentials): Promise<APIResponse> {
    return this.request.post('/api/session', { data: credentials });
  }

  getSession(): Promise<APIResponse> {
    return this.request.get('/api/session');
  }

  signOut(): Promise<APIResponse> {
    return this.request.delete('/api/session');
  }

  createInvoice(data: InvoiceInput): Promise<APIResponse> {
    return this.request.post('/api/invoices', { data });
  }

  getInvoice(reference: string): Promise<APIResponse> {
    return this.request.get(`/api/invoices/${encodeURIComponent(reference)}`);
  }

  listInvoices(): Promise<APIResponse> {
    return this.request.get('/api/invoices');
  }

  recordPayment(reference: string): Promise<APIResponse> {
    return this.request.put(`/api/invoices/${encodeURIComponent(reference)}/payment`);
  }

  matchPayment(reference: string): Promise<APIResponse> {
    return this.request.put(`/api/invoices/${encodeURIComponent(reference)}/reconciliation`);
  }

  importCsv(csv: string): Promise<APIResponse> {
    return this.request.post('/api/imports', { data: csv, headers: { 'content-type': 'text/csv' } });
  }

  exportCsv(): Promise<APIResponse> {
    return this.request.get('/api/exports/invoices.csv');
  }

  startTaxReport(): Promise<APIResponse> {
    return this.request.post('/api/tax-jobs');
  }

  getTaxJob(id: string): Promise<APIResponse> {
    return this.request.get(`/api/tax-jobs/${encodeURIComponent(id)}`);
  }

  // Seed means save an invoice for a later step. Use createInvoice directly to test a rejected request.
  async seedInvoice(invoiceData: InvoiceInput): Promise<Invoice> {
    const response = await this.createInvoice(invoiceData);
    expect(response.status(), `Create test invoice ${invoiceData.reference}`).toBe(201);
    return (await response.json()) as Invoice;
  }
}
