import { readFile } from 'node:fs/promises';
import { expect, type Download, type TestInfo } from '@playwright/test';
import { parse } from 'csv/sync';

interface ExportedInvoice {
  reference: string;
  customer: string;
  subtotalCents: string;
  taxCode: string;
  taxCents: string;
  totalCents: string;
  status: string;
}

export async function readInvoiceExport(download: Download, testInfo: TestInfo): Promise<ExportedInvoice[]> {
  expect(download.suggestedFilename()).toBe('invoices.csv');
  const destination = testInfo.outputPath('invoice-export.csv');
  await download.saveAs(destination);
  expect(await download.failure()).toBeNull();
  await testInfo.attach('Exported invoice CSV', { path: destination, contentType: 'text/csv' });
  const csv = await readFile(destination, 'utf8');
  return parse<ExportedInvoice>(csv, { columns: true, skip_empty_lines: true });
}
