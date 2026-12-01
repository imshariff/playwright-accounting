import { randomUUID } from 'node:crypto';
import { parse, stringify } from 'csv/sync';
import type { Invoice, InvoiceStatus, TaxJob, TaxSummary } from './contracts';
import { HttpError } from './http';

const importColumns = ['reference', 'customer', 'subtotal', 'taxCode'];
const rateBasisPoints = { STANDARD: 750, ZERO: 0 };
const maxSubtotalCents = 100_000_000;

function buildInvoice(input: unknown): Invoice {
  if (!input || typeof input !== 'object') {
    throw new HttpError(422, 'Provide an invoice object.');
  }

  const { reference, customer, subtotal, taxCode } = input as Record<string, unknown>;
  if (typeof reference !== 'string' || !/^[A-Z0-9-]{3,24}$/.test(reference)) {
    throw new HttpError(422, 'Reference must contain 3 to 24 uppercase letters, digits, or hyphens.');
  }
  if (typeof customer !== 'string' || !customer.trim() || customer.trim().length > 80) {
    throw new HttpError(422, 'Customer must contain 1 to 80 characters.');
  }
  if (typeof subtotal !== 'string' || !/^\d{1,7}(?:\.\d{1,2})?$/.test(subtotal)) {
    throw new HttpError(422, 'Subtotal must be a positive USD amount with at most two decimal places.');
  }
  if (taxCode !== 'STANDARD' && taxCode !== 'ZERO') {
    throw new HttpError(422, 'Choose STANDARD or ZERO as the tax code.');
  }

  // Convert the validated decimal text to whole cents before calculating tax.
  const [dollars, cents = ''] = subtotal.split('.');
  const subtotalCents = Number(dollars) * 100 + Number(cents.padEnd(2, '0'));
  if (subtotalCents < 1 || subtotalCents > maxSubtotalCents) {
    throw new HttpError(422, 'Subtotal must be between $0.01 and $1,000,000.00.');
  }

  const taxCents = Math.round((subtotalCents * rateBasisPoints[taxCode]) / 10_000);
  return {
    reference,
    customer: customer.trim(),
    subtotalCents,
    taxCode,
    taxCents,
    totalCents: subtotalCents + taxCents,
    status: 'Open',
  };
}

export class Ledger {
  private readonly invoices = new Map<string, Invoice>();
  private readonly jobs = new Map<string, { readyAt: number; report: TaxSummary }>();

  listInvoices(): Invoice[] {
    return [...this.invoices.values()];
  }

  getInvoice(reference: string): Invoice {
    const invoice = this.invoices.get(reference);
    if (!invoice) throw new HttpError(404, 'Invoice not found.');
    return invoice;
  }

  addInvoice(input: unknown): Invoice {
    const invoice = buildInvoice(input);
    if (this.invoices.has(invoice.reference)) {
      throw new HttpError(409, `Invoice ${invoice.reference} already exists.`);
    }
    this.invoices.set(invoice.reference, invoice);
    return invoice;
  }

  setInvoiceStatus(reference: string, next: Exclude<InvoiceStatus, 'Open'>): Invoice {
    const invoice = this.getInvoice(reference);
    // Repeating the same PUT returns the saved state, which makes the operation idempotent.
    if (invoice.status === next) return invoice;

    const precedingStatus = next === 'Paid' ? 'Open' : 'Paid';
    if (invoice.status !== precedingStatus) {
      throw new HttpError(409, `Only ${precedingStatus.toLowerCase()} invoices can move to ${next.toLowerCase()}.`);
    }

    const updated = { ...invoice, status: next };
    this.invoices.set(reference, updated);
    return updated;
  }

  importCsv(content: string): number {
    let rows: string[][];
    try {
      rows = parse(content, { bom: true, skip_empty_lines: true, trim: true });
    } catch {
      throw new HttpError(422, 'CSV is malformed or contains inconsistent columns.');
    }

    const [header, ...records] = rows;
    const hasExpectedColumns = header?.length === importColumns.length
      && importColumns.every((column, index) => header[index] === column);
    if (!hasExpectedColumns || records.length === 0) {
      throw new HttpError(422, 'CSV needs reference,customer,subtotal,taxCode and at least one invoice.');
    }

    // Stage the batch separately. A bad row leaves the existing ledger untouched.
    const staged = new Map<string, Invoice>();
    for (const [reference, customer, subtotal, taxCode] of records) {
      const invoice = buildInvoice({ reference, customer, subtotal, taxCode });
      if (this.invoices.has(invoice.reference) || staged.has(invoice.reference)) {
        throw new HttpError(409, `Invoice ${invoice.reference} already exists.`);
      }
      staged.set(invoice.reference, invoice);
    }

    for (const invoice of staged.values()) {
      this.invoices.set(invoice.reference, invoice);
    }
    return staged.size;
  }

  exportCsv(): string {
    return stringify(this.listInvoices(), {
      header: true,
      columns: ['reference', 'customer', 'subtotalCents', 'taxCode', 'taxCents', 'totalCents', 'status'],
      escape_formulas: true,
    });
  }

  startTaxJob(): TaxJob {
    const id = randomUUID();
    const report: TaxSummary = {
      invoiceCount: this.invoices.size,
      taxableSubtotalCents: 0,
      taxDueCents: 0,
      totalCents: 0,
    };

    for (const invoice of this.invoices.values()) {
      report.taxDueCents += invoice.taxCents;
      report.totalCents += invoice.totalCents;
      if (invoice.taxCode === 'STANDARD') {
        report.taxableSubtotalCents += invoice.subtotalCents;
      }
    }

    // Save the result now so later invoices stay outside this report's snapshot.
    this.jobs.set(id, { readyAt: Date.now() + 450, report });
    return { id, status: 'pending' };
  }

  getTaxJob(id: string): TaxJob {
    const job = this.jobs.get(id);
    if (!job) throw new HttpError(404, 'Tax report not found.');
    if (Date.now() < job.readyAt) return { id, status: 'pending' };
    return { id, status: 'ready', report: job.report };
  }
}
