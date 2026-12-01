import type { TaxJob, TaxSummary } from '../contracts';
import { currency, element, json, showError } from './dom';

async function waitForReport(id: string): Promise<TaxSummary> {
  // Poll the existing job at a bounded interval so the browser can show progress.
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const job = await json<TaxJob>(`/api/tax-jobs/${id}`, { signal: AbortSignal.timeout(2000) });
    if (job.status === 'ready') return job.report;
    await new Promise<void>((resolve) => setTimeout(resolve, 120));
  }
  throw new Error('Tax report is taking longer than expected. Try again.');
}

export function connectTaxReport(): void {
  const button = element<HTMLButtonElement>('#build-report');
  const status = element('#tax-status');
  const errorMessage = element('#tax-error');
  const result = element('#tax-result');

  button.addEventListener('click', async () => {
    button.disabled = true;
    errorMessage.hidden = true;
    result.hidden = true;
    status.textContent = 'Preparing tax report…';

    try {
      const job = await json<TaxJob>('/api/tax-jobs', { method: 'POST' });
      const report = await waitForReport(job.id);
      element('#tax-invoice-count').textContent = String(report.invoiceCount);
      element('#tax-subtotal').textContent = currency(report.taxableSubtotalCents);
      element('#tax-due').textContent = currency(report.taxDueCents);
      element('#tax-total').textContent = currency(report.totalCents);
      result.hidden = false;
      status.textContent = 'Tax report ready.';
    } catch (error) {
      status.textContent = '';
      showError(errorMessage, error);
    } finally {
      button.disabled = false;
    }
  });

  button.disabled = false;
}
