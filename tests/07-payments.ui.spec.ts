import { test, expect } from './fixtures';
import { createInvoice } from './createInvoice';

// 07 · Each test has one invoice. A native dialog must be answered while the click is pending.
test('07-01 Cancel a payment, then confirm and match it by dragging', async ({ page, invoices }) => {
  // 1. Save an invoice and find its payment button.
  await invoices.open();
  const invoice = { reference: 'PAY-101', customer: 'City Books', subtotal: '100.00' };
  await invoices.fillInvoice(invoice);
  await invoices.saveButton.click();
  const row = invoices.getRow('PAY-101');
  await expect(row.getByRole('cell', { name: 'Open' })).toBeVisible();
  const pay = row.getByRole('button', { name: 'Record payment' });

  // 2. Listen once, cancel the question and check the invoice is still open.
  let dialogType = '';
  let question = '';
  page.once('dialog', async dialog => {
    dialogType = dialog.type();
    question = dialog.message();
    await dialog.dismiss();
  });
  await pay.click();
  expect(dialogType).toBe('confirm');
  expect(question).toBe('Record payment for PAY-101?');
  await expect(row.getByRole('cell', { name: 'Open' })).toBeVisible();

  // 3. Accept the next question. Paid invoices disappear until we include them.
  page.once('dialog', async dialog => {
    await dialog.accept();
  });
  await pay.click();
  await expect(row).toHaveCount(0);
  const includePaid = page.getByLabel('Include settled invoices');
  await includePaid.check();
  await expect(row.getByRole('cell', { name: 'Paid' })).toBeVisible();

  // 4. Drag the card from its top corner to avoid clicking the button inside it.
  const unmatchedList = page.getByRole('group', { name: 'Unmatched payments' });
  const card = unmatchedList.getByRole('listitem').filter({ hasText: 'PAY-101' });
  const matchedList = page.getByRole('group', { name: 'Matched payments', exact: true });
  await expect(card).toBeVisible();
  await card.dragTo(matchedList, { sourcePosition: { x: 8, y: 8 } });
  await expect(page.getByText('Matched payment for PAY-101.')).toBeVisible();
  await expect(card).toHaveCount(0);
  await expect(matchedList.getByText('PAY-101')).toBeVisible();

  // 5. Reload to prove the new status was saved.
  await page.reload();
  await includePaid.check();
  await expect(row.getByRole('cell', { name: 'Reconciled' })).toBeVisible();
  await expect(matchedList.getByText('PAY-101')).toBeVisible();
});

test('07-02 Match a paid invoice with Enter and check the API', async ({ page, invoices }) => {
  // 1. Prepare the paid invoice through the API.
  await createInvoice(page.request, {
    reference: 'PAY-102', customer: 'City Books', subtotal: '50.00', taxCode: 'ZERO',
  });
  const payment = await page.request.put('/api/invoices/PAY-102/payment');
  expect(payment.status()).toBe(200);

  // 2. Match it using only the keyboard.
  await invoices.open();
  await page.getByRole('button', { name: 'Match PAY-102' }).press('Enter');
  const matched = page.getByRole('group', { name: 'Matched payments', exact: true });
  await expect(matched.getByText('PAY-102')).toBeVisible();

  // 3. Check the saved status independently of the screen.
  const saved = await page.request.get('/api/invoices/PAY-102');
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toMatchObject({ status: 'Reconciled' });
});
