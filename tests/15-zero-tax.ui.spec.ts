import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';

// 15 · Sample answer. Try the interview task in StartHere.md first.
test('15-01 Match the invoice reference and check zero tax', { tag: '@practice' }, async ({ page, invoices }) => {
  // 1. The first customer has the same name as the second invoice reference.
  await createInvoice(page.request, {
    reference: 'INV-101', customer: 'ZERO-101', subtotal: '100.00', taxCode: 'STANDARD',
  });
  await createInvoice(page.request, {
    reference: 'ZERO-101', customer: 'River Books', subtotal: '80.00', taxCode: 'ZERO',
  });

  // 2. Verify both invoices loaded and the row was found by reference alone.
  await invoices.open();
  await expect(page.getByText('2 invoices shown.')).toBeVisible();
  const row = invoices.getRow('ZERO-101');
  await expect(row).toHaveCount(1);

  // 3. With zero tax, the subtotal and total must match.
  await expect(row.getByRole('cell')).toHaveText([
    'ZERO-101', 'River Books', '$80.00', '$0.00', '$80.00', 'Open', /Preview.*Record payment/,
  ]);
});
