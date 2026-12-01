import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { demoCredentials } from './contracts';
import { HttpError, readBody, readJson, sendJson } from './http';
import { Ledger } from './ledger';

const cookieName = 'ledger_session';
const cookieAttributes = 'Path=/; HttpOnly; SameSite=Lax';

// Each sign-in creates its own ledger. Tests can share demo credentials and still isolate their data.
const sessions = new Map<string, Ledger>();

function getSessionId(request: IncomingMessage): string | undefined {
  const prefix = `${cookieName}=`;
  const cookie = request.headers.cookie?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
}

export function hasSession(request: IncomingMessage): boolean {
  const id = getSessionId(request);
  return id !== undefined && sessions.has(id);
}

export async function handleApiRequest(
  request: IncomingMessage,
  response: ServerResponse,
  pathname: string,
): Promise<void> {
  const method = request.method;
  const sessionId = getSessionId(request);

  if (method === 'POST' && pathname === '/api/session') {
    const credentials = await readJson(request);
    if (!credentials || typeof credentials !== 'object'
      || !('email' in credentials) || !('password' in credentials)
      || credentials.email !== demoCredentials.email || credentials.password !== demoCredentials.password) {
      throw new HttpError(401, 'Email or password is incorrect.');
    }

    if (sessionId) sessions.delete(sessionId);

    const newId = randomUUID();
    sessions.set(newId, new Ledger());
    response.setHeader('Set-Cookie', `${cookieName}=${newId}; ${cookieAttributes}`);
    return sendJson(response, 201, { email: demoCredentials.email });
  }

  if (method === 'DELETE' && pathname === '/api/session') {
    if (sessionId) sessions.delete(sessionId);
    response.writeHead(204, { 'Set-Cookie': `${cookieName}=; Max-Age=0; ${cookieAttributes}` });
    response.end();
    return;
  }

  // Login and logout are handled above. All remaining API routes use the current session's ledger.
  const ledger = sessionId ? sessions.get(sessionId) : undefined;
  if (!ledger) throw new HttpError(401, 'Sign in to access your ledger.');

  if (method === 'GET' && pathname === '/api/session') {
    return sendJson(response, 200, { email: demoCredentials.email });
  }

  if (method === 'GET' && pathname === '/api/invoices') {
    return sendJson(response, 200, { invoices: ledger.listInvoices() });
  }

  if (method === 'POST' && pathname === '/api/invoices') {
    const input = await readJson(request);
    return sendJson(response, 201, ledger.addInvoice(input));
  }

  const invoiceRoute = /^\/api\/invoices\/([A-Z0-9-]+)(?:\/(payment|reconciliation))?$/.exec(pathname);
  const reference = invoiceRoute?.[1];
  const action = invoiceRoute?.[2];
  if (reference) {
    if (method === 'GET' && !action) {
      return sendJson(response, 200, ledger.getInvoice(reference));
    }
    if (method === 'PUT' && action) {
      const nextStatus = action === 'payment' ? 'Paid' : 'Reconciled';
      return sendJson(response, 200, ledger.setInvoiceStatus(reference, nextStatus));
    }
  }

  if (method === 'POST' && pathname === '/api/imports') {
    const csv = await readBody(request, 'text/csv');
    return sendJson(response, 201, { imported: ledger.importCsv(csv) });
  }

  if (method === 'GET' && pathname === '/api/exports/invoices.csv') {
    const csv = ledger.exportCsv();
    response.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="invoices.csv"',
    });
    response.end(csv);
    return;
  }

  if (method === 'POST' && pathname === '/api/tax-jobs') {
    return sendJson(response, 202, ledger.startTaxJob());
  }

  const taxRoute = /^\/api\/tax-jobs\/([0-9a-f-]+)$/.exec(pathname);
  const jobId = taxRoute?.[1];
  if (method === 'GET' && jobId) {
    return sendJson(response, 200, ledger.getTaxJob(jobId));
  }

  throw new HttpError(404, 'API route not found.');
}
