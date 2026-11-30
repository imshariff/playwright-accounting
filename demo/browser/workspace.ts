import type { Invoice, TaxJob, TaxSummary } from '../contracts';
import { currency, element, json, showError } from './dom';
import './tax-policy';

const invoiceForm = element<HTMLFormElement>('#invoice-form');
const saveInvoice = element<HTMLButtonElement>('button[type="submit"]', invoiceForm);
const importForm = element<HTMLFormElement>('#import-form');
const importInvoices = element<HTMLButtonElement>('button[type="submit"]', importForm);
const reportButton = element<HTMLButtonElement>('#build-report');
const signOut = element<HTMLButtonElement>('#sign-out');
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

function renderLedger(): void {
  const query = search.value.trim().toLowerCase();
  const visible = invoices.filter((invoice) => {
    const matches = [invoice.reference, invoice.customer].some((value) => value.toLowerCase().includes(query));
    return matches && (showSettled.checked || invoice.status === 'Open');
  });

  const rows = visible.map((invoice) => {
    const row = document.createElement('tr');
    row.append(
      cell(invoice.reference),
      cell(invoice.customer),
      cell(currency(invoice.subtotalCents)),
      cell(currency(invoice.taxCents)),
      cell(currency(invoice.totalCents)),
      cell(invoice.status),
    );

    const actions = cell('');
    const preview = document.createElement('a');
    preview.href = `/print?reference=${encodeURIComponent(invoice.reference)}`;
    preview.target = '_blank';
    preview.rel = 'noopener';
    preview.textContent = 'Preview';
    actions.append(preview);

    if (invoice.status === 'Open') {
      const pay = document.createElement('button');
      pay.type = 'button';
      pay.className = 'secondary';
      pay.textContent = 'Record payment';
      pay.addEventListener('click', async () => {
        if (!window.confirm(`Record payment for ${invoice.reference}?`)) return;
        pay.disabled = true;
        const errorMessage = element('#workspace-error');
        errorMessage.hidden = true;
        try {
          await json<Invoice>(`/api/invoices/${invoice.reference}/payment`, { method: 'PUT' });
          await refreshBook();
        } catch (error) {
          showError(errorMessage, error);
          pay.disabled = false;
        }
      });
      actions.append(pay);
    }
    row.append(actions);
    return row;
  });

  element('#invoice-rows').replaceChildren(...rows);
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
    await refreshBook();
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

    const match = document.createElement('button');
    match.type = 'button';
    match.className = 'secondary';
    match.textContent = `Match ${invoice.reference}`;
    match.addEventListener('click', async () => {
      match.disabled = true;
      await matchPayment(invoice.reference);
      match.disabled = false;
    });
    card.append(match);
    unmatched.append(card);
  }
}

async function refreshBook(): Promise<void> {
  const refresh = ++latestRefresh;
  const book = await json<{ invoices: Invoice[] }>('/api/invoices');
  if (refresh !== latestRefresh) return;
  invoices = book.invoices;
  renderLedger();
  renderPayments();
}

invoiceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const errorMessage = element('#invoice-error');
  const status = element('#invoice-status');
  errorMessage.hidden = true;
  status.textContent = '';
  saveInvoice.disabled = true;

  try {
    const invoice = await json<Invoice>('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(invoiceForm))),
    });
    invoiceForm.reset();
    element('#rate-feedback').textContent = '';
    await refreshBook();
    status.textContent = `Created invoice ${invoice.reference}.`;
  } catch (error) {
    showError(errorMessage, error);
  } finally {
    saveInvoice.disabled = false;
  }
});

importForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const file = element<HTMLInputElement>('#invoice-file').files?.[0];
  if (!file) return;

  const status = element('#import-status');
  const errorMessage = element('#import-error');
  errorMessage.hidden = true;
  status.textContent = '';
  importInvoices.disabled = true;

  try {
    const result = await json<{ imported: number }>('/api/imports', {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: await file.text(),
    });
    importForm.reset();
    await refreshBook();
    const noun = result.imported === 1 ? 'invoice' : 'invoices';
    status.textContent = `Imported ${result.imported} ${noun}.`;
  } catch (error) {
    showError(errorMessage, error);
  } finally {
    importInvoices.disabled = false;
  }
});

dropZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('drag-over');
  const reference = event.dataTransfer?.getData('text/plain');
  if (reference) void matchPayment(reference);
});

search.addEventListener('input', renderLedger);
showSettled.addEventListener('change', renderLedger);

const rateFrame = element<HTMLIFrameElement>('iframe[title="Tax rate guide"]');
window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin || event.source !== rateFrame.contentWindow) return;
  const code = event.data?.taxCode;
  if (code !== 'STANDARD' && code !== 'ZERO') return;
  element<HTMLSelectElement>('#tax-code').value = code;
  element('#rate-feedback').textContent = `Applied ${code} tax code.`;
});

async function waitForReport(job: TaxJob): Promise<TaxSummary> {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const current = await json<TaxJob>(`/api/tax-jobs/${job.id}`, { signal: AbortSignal.timeout(2000) });
    if (current.status === 'ready') return current.report;
    await new Promise<void>((resolve) => setTimeout(resolve, 120));
  }
  throw new Error('Tax report is taking longer than expected. Try again.');
}

reportButton.addEventListener('click', async () => {
  const status = element('#tax-status');
  const errorMessage = element('#tax-error');
  reportButton.disabled = true;
  errorMessage.hidden = true;
  element('#tax-result').hidden = true;
  status.textContent = 'Preparing tax report…';

  try {
    const job = await json<TaxJob>('/api/tax-jobs', { method: 'POST' });
    const report = await waitForReport(job);
    element('#tax-invoice-count').textContent = String(report.invoiceCount);
    element('#tax-subtotal').textContent = currency(report.taxableSubtotalCents);
    element('#tax-due').textContent = currency(report.taxDueCents);
    element('#tax-total').textContent = currency(report.totalCents);
    element('#tax-result').hidden = false;
    status.textContent = 'Tax report ready.';
  } catch (error) {
    status.textContent = '';
    showError(errorMessage, error);
  } finally {
    reportButton.disabled = false;
  }
});

signOut.addEventListener('click', async () => {
  try {
    const response = await fetch('/api/session', { method: 'DELETE' });
    if (!response.ok) throw new Error('Could not sign out.');
    window.location.assign('/login');
  } catch (error) {
    showError(element('#workspace-error'), error);
  }
});

signOut.disabled = false;
reportButton.disabled = false;
void refreshBook()
  .catch((error: unknown) => showError(element('#workspace-error'), error))
  .finally(() => {
    saveInvoice.disabled = false;
    importInvoices.disabled = false;
  });
