import type { TaxJob } from '../../demo/contracts';
import { invoice } from '../data/invoices';
import { expect, test } from '../support/fixtures';

test('completes an asynchronous report for the ledger snapshot at submission', { tag: '@tax' }, async ({ api }) => {
  await api.seedInvoice(invoice({ subtotal: '100.00' }));
  await api.seedInvoice(invoice({ subtotal: '50.00', taxCode: 'ZERO' }));

  const start = await api.startTaxReport();
  expect(start.status()).toBe(202);
  const pending = (await start.json()) as TaxJob;
  expect(pending).toEqual({ id: expect.any(String), status: 'pending' });

  await api.seedInvoice(invoice({ subtotal: '200.00' }));

  await expect.poll(async () => {
    const response = await api.taxJob(pending.id);
    expect(response.status()).toBe(200);
    return ((await response.json()) as TaxJob).status;
  }, {
    message: 'Wait for the accepted tax report to become ready',
    intervals: [100, 200, 400],
    timeout: 7_000,
  }).toBe('ready');

  const final = await api.taxJob(pending.id);
  expect(final.status()).toBe(200);
  expect(await final.json()).toEqual({
    id: pending.id,
    status: 'ready',
    report: {
      invoiceCount: 2,
      taxableSubtotalCents: 10_000,
      taxDueCents: 750,
      totalCents: 15_750,
    },
  });
});
