import { test, expect } from './fixtures';
import { createInvoiceViaApi } from './createInvoiceViaApi';

// 09 · A tax report includes the invoices that existed when it started.
test('09-01 Leave later invoices out of a running report', { tag: '@tax' }, async ({ api }) => {
  // 1. Save one taxable invoice and one with zero tax.
  await createInvoiceViaApi(api, {
    reference: 'TAX-101', customer: 'River Books', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoiceViaApi(api, {
    reference: 'TAX-102', customer: 'City Books', subtotal: '50.00', taxCode: 'ZERO',
  });

  // 2. A 202 reply means the server accepted the job. Keep its ID.
  const start = await api.post('/api/tax-jobs');
  expect(start.status()).toBe(202);
  const job: { id: string } = await start.json();
  expect(job).toEqual({ id: expect.any(String), status: 'pending' });
  const reportUrl = `/api/tax-jobs/${job.id}`;

  // 3. This invoice arrived too late to be counted.
  await createInvoiceViaApi(api, {
    reference: 'TAX-103', customer: 'Book Shop', subtotal: '200.00', taxCode: 'STANDARD',
  });

  // 4. Repeat GET until the same job is ready. Another POST would start a new report.
  await expect.poll(async () => {
    const response = await api.get(reportUrl);
    expect(response.status()).toBe(200);
    const result = await response.json();
    return result.status;
  }).toBe('ready');

  // 5. Check the two original invoices and their totals in cents.
  const finished = await api.get(reportUrl);
  expect(finished.status()).toBe(200);
  expect(await finished.json()).toEqual({
    id: job.id,
    status: 'ready',
    report: { invoiceCount: 2, taxableSubtotalCents: 10000, taxDueCents: 750, totalCents: 15750 },
  });
});
