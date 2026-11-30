import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { Book } from './book';
import { demoCredentials } from './contracts';
import { HttpError, readBody, readJson, sendJson } from './http';
import { accountingPort } from './runtime';

const cookieName = 'ledger_session';
const cookieAttributes = 'Path=/; HttpOnly; SameSite=Lax';
const sessions = new Map<string, Book>();
const pageFiles = new Map([
  ['/login', 'login.html'],
  ['/workspace', 'workspace.html'],
  ['/print', 'print.html'],
  ['/rates', 'rates.html'],
]);
const browserFiles = new Set(['login.js', 'workspace.js', 'print.js', 'rates.js']);
const publicDir = join(__dirname, '../demo/public');

function getSessionId(request: IncomingMessage): string | undefined {
  const prefix = `${cookieName}=`;
  const cookie = request.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
}

async function sendFile(response: ServerResponse, filePath: string, contentType: string): Promise<void> {
  const file = await readFile(filePath);
  response.writeHead(200, { 'Content-Type': contentType });
  response.end(file);
}

function redirect(response: ServerResponse, location: string): void {
  response.writeHead(302, { Location: location });
  response.end();
}

async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1');
  const method = request.method;
  const sessionId = getSessionId(request);
  const book = sessionId ? sessions.get(sessionId) : undefined;
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');

  if (method === 'GET' && pathname === '/health') {
    return sendJson(response, 200, { status: 'ready' });
  }

  if (method === 'GET' && pathname === '/') {
    return redirect(response, book ? '/workspace' : '/login');
  }

  if (method === 'GET' && pathname === '/assets/app.css') {
    return sendFile(response, join(publicDir, 'app.css'), 'text/css; charset=utf-8');
  }

  if (method === 'GET' && pathname.startsWith('/assets/')) {
    const asset = pathname.slice('/assets/'.length);
    if (browserFiles.has(asset)) {
      return sendFile(response, join(__dirname, 'browser', asset), 'text/javascript; charset=utf-8');
    }
  }

  const pageFile = pageFiles.get(pathname);
  if (method === 'GET' && pageFile) {
    if (pathname === '/login' && book) return redirect(response, '/workspace');
    if (pathname !== '/login' && !book) return redirect(response, '/login');
    return sendFile(response, join(publicDir, pageFile), 'text/html; charset=utf-8');
  }

  if (method === 'POST' && pathname === '/api/session') {
    const credentials = await readJson(request);
    if (!credentials || typeof credentials !== 'object'
      || !('email' in credentials) || !('password' in credentials)
      || credentials.email !== demoCredentials.email || credentials.password !== demoCredentials.password) {
      throw new HttpError(401, 'Email or password is incorrect.');
    }

    if (sessionId) sessions.delete(sessionId);
    const newSessionId = randomUUID();
    sessions.set(newSessionId, new Book());
    response.setHeader('Set-Cookie', `${cookieName}=${newSessionId}; ${cookieAttributes}`);
    return sendJson(response, 201, { email: demoCredentials.email });
  }

  if (method === 'DELETE' && pathname === '/api/session') {
    if (sessionId) sessions.delete(sessionId);
    response.writeHead(204, { 'Set-Cookie': `${cookieName}=; Max-Age=0; ${cookieAttributes}` });
    response.end();
    return;
  }

  if (!pathname.startsWith('/api/')) throw new HttpError(404, 'Page not found.');
  if (!book) throw new HttpError(401, 'Sign in to access your ledger.');

  if (method === 'GET' && pathname === '/api/session') {
    return sendJson(response, 200, { email: demoCredentials.email });
  }

  if (method === 'GET' && pathname === '/api/invoices') {
    return sendJson(response, 200, { invoices: book.list() });
  }

  if (method === 'POST' && pathname === '/api/invoices') {
    return sendJson(response, 201, book.add(await readJson(request)));
  }

  const invoiceRoute = /^\/api\/invoices\/([A-Z0-9-]+)(?:\/(payment|reconciliation))?$/.exec(pathname);
  const reference = invoiceRoute?.[1];
  const action = invoiceRoute?.[2];
  if (reference) {
    if (method === 'GET' && !action) return sendJson(response, 200, book.get(reference));
    if (method === 'PUT' && action) {
      const next = action === 'payment' ? 'Paid' : 'Reconciled';
      return sendJson(response, 200, book.updateStatus(reference, next));
    }
  }

  if (method === 'POST' && pathname === '/api/imports') {
    const content = await readBody(request, 'text/csv');
    return sendJson(response, 201, { imported: book.importCsv(content) });
  }

  if (method === 'GET' && pathname === '/api/exports/invoices.csv') {
    response.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="invoices.csv"',
    });
    response.end(book.exportCsv());
    return;
  }

  if (method === 'POST' && pathname === '/api/tax-jobs') {
    return sendJson(response, 202, book.startTaxJob());
  }

  const taxRoute = /^\/api\/tax-jobs\/([0-9a-f-]+)$/.exec(pathname);
  if (method === 'GET' && taxRoute?.[1]) {
    return sendJson(response, 200, book.taxJob(taxRoute[1]));
  }

  throw new HttpError(404, 'API route not found.');
}

const port = accountingPort();
const server = createServer((request, response) => {
  void handleRequest(request, response).catch((error: unknown) => {
    if (error instanceof HttpError) {
      sendJson(response, error.status, { error: error.message });
      return;
    }
    console.error(error);
    sendJson(response, 500, { error: 'An unexpected error occurred.' });
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Ledger Lab listening on http://127.0.0.1:${port}`);
});

process.on('SIGTERM', () => server.close());
