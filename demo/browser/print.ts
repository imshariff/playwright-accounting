import type { Invoice } from '../contracts';
import { currency, element, json, showError } from './dom';

async function showPreview(): Promise<void> {
  const reference = new URLSearchParams(window.location.search).get('reference');
  if (!reference) throw new Error('Choose an invoice from your ledger.');

  const invoice = await json<Invoice>(`/api/invoices/${encodeURIComponent(reference)}`);
  element('#preview-reference').textContent = invoice.reference;
  element('#preview-customer').textContent = invoice.customer;
  element('#preview-total').textContent = currency(invoice.totalCents);
  element('#preview-status').textContent = invoice.status;
  element('#preview-details').hidden = false;
}

void showPreview().catch((error: unknown) => showError(element('#preview-error'), error));
