/**
 * Practice POST for an asynchronous job, expect.poll on its GET, and checking that the
 * result uses the original invoice set.
 */

import type { TaxJob } from '../../demo/contracts';
import { newInvoiceData } from '../data/invoices';
import { expect, test } from '../fixtures';

test('POST tax report returns 202 and polling GET verifies the original invoice totals', { tag: '@tax' }, async ({ api }) => {
  await test.step('Create one taxable and one zero-rated invoice', async () => {
    await api.createTestInvoice(newInvoiceData({ subtotal: '100.00' }));
    await api.createTestInvoice(newInvoiceData({ subtotal: '50.00', taxCode: 'ZERO' }));
  });

  const jobId = await test.step('Start the report and retain its pending job ID', async () => {
    const response = await api.startTaxReport();
    expect(response.status()).toBe(202);
    const job = (await response.json()) as TaxJob;
    expect(job).toEqual({ id: expect.any(String), status: 'pending' });
    return job.id;
  });

  await test.step('Add another invoice after starting the report', async () => {
    await api.createTestInvoice(newInvoiceData({ subtotal: '200.00' }));
  });

  await test.step('Poll the job until it is ready', async () => {
    // Repeat the status GET with a deadline. A second POST would start a different report.
    await expect.poll(async () => {
      const response = await api.getTaxJob(jobId);
      expect(response.status()).toBe(200);
      const job = (await response.json()) as TaxJob;
      return job.status;
    }, {
      message: 'Wait for the accepted tax report to become ready',
      intervals: [100, 200, 400],
      timeout: 7_000,
    }).toBe('ready');
  });

  await test.step('Read the result and confirm that it includes only the first two invoices', async () => {
    const response = await api.getTaxJob(jobId);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({
      id: jobId,
      status: 'ready',
      report: {
        invoiceCount: 2,
        taxableSubtotalCents: 10_000,
        taxDueCents: 750,
        totalCents: 15_750,
      },
    });
  });
});
