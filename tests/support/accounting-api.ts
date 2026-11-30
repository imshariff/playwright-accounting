import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { Credentials, Invoice, InvoiceInput } from '../../demo/contracts';

export class AccountingApi {
  constructor(private readonly request: APIRequestContext) {}

  signIn(credentials: Credentials): Promise<APIResponse> {
    return this.request.post('/api/session', { data: credentials });
  }

  signOut(): Promise<APIResponse> {
    return this.request.delete('/api/session');
  }

  session(): Promise<APIResponse> {
    return this.request.get('/api/session');
  }

  createInvoice(data: InvoiceInput): Promise<APIResponse> {
    return this.request.post('/api/invoices', { data });
  }

  async seedInvoice(data: InvoiceInput): Promise<Invoice> {
    const response = await this.createInvoice(data);
    expect(response.status(), `Seed invoice ${data.reference}`).toBe(201);
    return response.json() as Promise<Invoice>;
  }

  invoice(reference: string): Promise<APIResponse> {
    return this.request.get(`/api/invoices/${encodeURIComponent(reference)}`);
  }

  listInvoices(): Promise<APIResponse> {
    return this.request.get('/api/invoices');
  }

  recordPayment(reference: string): Promise<APIResponse> {
    return this.request.put(`/api/invoices/${encodeURIComponent(reference)}/payment`);
  }

  reconcile(reference: string): Promise<APIResponse> {
    return this.request.put(`/api/invoices/${encodeURIComponent(reference)}/reconciliation`);
  }

  importCsv(data: string): Promise<APIResponse> {
    return this.request.post('/api/imports', { data, headers: { 'content-type': 'text/csv' } });
  }

  startTaxReport(): Promise<APIResponse> {
    return this.request.post('/api/tax-jobs');
  }

  taxJob(id: string): Promise<APIResponse> {
    return this.request.get(`/api/tax-jobs/${encodeURIComponent(id)}`);
  }
}
