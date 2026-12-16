import type { Invoice } from '../contracts';
import { currency, element, json, showError } from './dom';

const search = element<HTMLInputElement>('#search');
const showSettled = element<HTMLInputElement>('#show-settled');
const dropZone = element('#drop-zone');

let invoices: Invoice[] = [];
let latestRefresh = 0;

function cell(value: string): HTMLTableCellElement {
  const td = document.createElement('td');
  td.textContent = value;
  return td;
}

function paymentButton(invoice: Invoice): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = 'Record payment';

  button.addEventListener('click', async () => {
    if (!window.confirm(`Record payment for ${invoice.reference}?`)) return;

    button.disabled = true;
    const errorMessage = element('#workspace-error');
    errorMessage.hidden = true;

    try {
      await json<Invoice>(`/api/invoices/${encodeURIComponent(invoice.reference)}/payment`, { method: 'PUT' });
      await refreshLedger();
    } catch (error) {
      showError(errorMessage, error);
      button.disabled = false;
    }
  });
  return button;
}

function invoiceRow(invoice: Invoice): HTMLTableRowElement {
  const row = document.createElement('tr');
  // The reference identifies the row even when another customer has the same name.
  row.dataset.testid = `invoice-${invoice.reference}`;
  row.append(
    cell(invoice.reference),
    cell(invoice.customer),
    cell(currency(invoice.subtotalCents)),
    cell(currency(invoice.taxCents)),
    cell(currency(invoice.totalCents)),
    cell(invoice.status),
  );

  const preview = document.createElement('a');
  preview.href = `/print?reference=${encodeURIComponent(invoice.reference)}`;
  preview.target = '_blank';
  preview.rel = 'noopener';
  preview.textContent = 'Preview';

  const actions = document.createElement('td');
  actions.append(preview);
  if (invoice.status === 'Open') actions.append(paymentButton(invoice));
  row.append(actions);
  return row;
}

function renderInvoices(): void {
  const query = search.value.trim().toLowerCase();
  const visible = invoices.filter((invoice) => {
    const matchesSearch = [invoice.reference, invoice.customer].some((value) => value.toLowerCase().includes(query));
    return matchesSearch && (showSettled.checked || invoice.status === 'Open');
  });

  element('#invoice-rows').replaceChildren(...visible.map(invoiceRow));
  const noun = visible.length === 1 ? 'invoice' : 'invoices';
  element('#ledger-status').textContent = `${visible.length} ${noun} shown.`;
}

async function matchPayment(reference: string): Promise<void> {
  const errorMessage = element('#reconciliation-error');
  const status = element('#reconciliation-status');
  errorMessage.hidden = true;
  status.textContent = '';

  try {
    await json<Invoice>(`/api/invoices/${encodeURIComponent(reference)}/reconciliation`, { method: 'PUT' });
    await refreshLedger();
    status.textContent = `Matched payment for ${reference}.`;
  } catch (error) {
    showError(errorMessage, error);
  }
}

function renderPayments(): void {
  const unmatched = element('#unmatched');
  const matched = element('#matched');
  unmatched.replaceChildren();
  matched.replaceChildren();

  for (const invoice of invoices) {
    if (invoice.status === 'Open') continue;

    const card = document.createElement('li');
    card.textContent = invoice.reference;
    if (invoice.status === 'Reconciled') {
      matched.append(card);
      continue;
    }

    card.draggable = true;
    card.addEventListener('dragstart', (event) => {
      if (!event.dataTransfer) return;
      event.dataTransfer.setData('text/plain', invoice.reference);
      event.dataTransfer.effectAllowed = 'move';
    });

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.textContent = `Match ${invoice.reference}`;
    button.addEventListener('click', async () => {
      button.disabled = true;
      await matchPayment(invoice.reference);
      button.disabled = false;
    });
    card.append(button);
    unmatched.append(card);
  }
}

export async function refreshLedger(): Promise<void> {
  const refresh = ++latestRefresh;
  const ledger = await json<{ invoices: Invoice[] }>('/api/invoices');

  // A slower response from an earlier refresh must not overwrite the latest request.
  if (refresh !== latestRefresh) return;
  invoices = ledger.invoices;
  renderInvoices();
  renderPayments();
}

export function connectLedgerControls(): void {
  search.addEventListener('input', renderInvoices);
  showSettled.addEventListener('change', renderInvoices);

  dropZone.addEventListener('dragover', (event) => {
    // Preventing the default dragover behavior makes this element a valid drop target.
    event.preventDefault();
    dropZone.classList.add('drag-over');
  });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropZone.classList.remove('drag-over');
    const reference = event.dataTransfer?.getData('text/plain');
    // Mouse and keyboard interactions save through the same endpoint.
    if (reference) void matchPayment(reference);
  });
}
