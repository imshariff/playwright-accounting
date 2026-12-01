import type { Invoice } from '../contracts';
import { element, json, showError } from './dom';
import { connectLedgerControls, refreshLedger } from './ledger';
import './tax-policy';
import { connectTaxReport } from './tax-report';

const invoiceForm = element<HTMLFormElement>('#invoice-form');
const saveButton = element<HTMLButtonElement>('button[type="submit"]', invoiceForm);
const importForm = element<HTMLFormElement>('#import-form');
const importButton = element<HTMLButtonElement>('button[type="submit"]', importForm);
const signOutButton = element<HTMLButtonElement>('#sign-out');
const rateFrame = element<HTMLIFrameElement>('iframe[title="Tax rate guide"]');
const workspaceError = element('#workspace-error');

async function saveInvoice(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const errorMessage = element('#invoice-error');
  const status = element('#invoice-status');
  errorMessage.hidden = true;
  status.textContent = '';
  saveButton.disabled = true;

  try {
    const invoice = await json<Invoice>('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(invoiceForm))),
    });

    // Keep the user's input available for correction if the request fails.
    invoiceForm.reset();
    element('#rate-feedback').textContent = '';
    await refreshLedger();
    status.textContent = `Created invoice ${invoice.reference}.`;
  } catch (error) {
    showError(errorMessage, error);
  } finally {
    saveButton.disabled = false;
  }
}

async function importInvoices(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const file = element<HTMLInputElement>('#invoice-file').files?.[0];
  if (!file) return;

  const status = element('#import-status');
  const errorMessage = element('#import-error');
  errorMessage.hidden = true;
  status.textContent = '';
  importButton.disabled = true;

  try {
    const result = await json<{ imported: number }>('/api/imports', {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: await file.text(),
    });
    importForm.reset();
    await refreshLedger();
    const noun = result.imported === 1 ? 'invoice' : 'invoices';
    status.textContent = `Imported ${result.imported} ${noun}.`;
  } catch (error) {
    showError(errorMessage, error);
  } finally {
    importButton.disabled = false;
  }
}

function applyRateFromFrame(event: MessageEvent): void {
  // Accept rate choices only from the tax guide iframe served by this app.
  if (event.origin !== window.location.origin || event.source !== rateFrame.contentWindow) return;

  const code = event.data?.taxCode;
  if (code !== 'STANDARD' && code !== 'ZERO') return;
  element<HTMLSelectElement>('#tax-code').value = code;
  element('#rate-feedback').textContent = `Applied ${code} tax code.`;
}

async function signOut(): Promise<void> {
  try {
    const response = await fetch('/api/session', { method: 'DELETE' });
    if (!response.ok) throw new Error('Could not sign out.');
    window.location.assign('/login');
  } catch (error) {
    showError(workspaceError, error);
  }
}

invoiceForm.addEventListener('submit', saveInvoice);
importForm.addEventListener('submit', importInvoices);
window.addEventListener('message', applyRateFromFrame);
signOutButton.addEventListener('click', signOut);
signOutButton.disabled = false;

connectLedgerControls();
connectTaxReport();

// Load the starting ledger before enabling actions that write to it.
void refreshLedger()
  .catch((error: unknown) => showError(workspaceError, error))
  .finally(() => {
    saveButton.disabled = false;
    importButton.disabled = false;
  });
