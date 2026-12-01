import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { handleApiRequest, hasSession } from './api';
import { HttpError, sendJson } from './http';
import { accountingPort } from './runtime';

const pageFiles = new Map([
  ['/login', 'login.html'],
  ['/workspace', 'workspace.html'],
  ['/print', 'print.html'],
  ['/rates', 'rates.html'],
]);
const browserFiles = new Set(['login.js', 'workspace.js', 'print.js', 'rates.js']);
const publicDir = join(__dirname, '../demo/public');

async function sendFile(response: ServerResponse, filePath: string, contentType: string): Promise<void> {
  const file = await readFile(filePath);
  response.writeHead(200, { 'Content-Type': contentType });
  response.end(file);
}

function redirect(response: ServerResponse, location: string): void {
  response.writeHead(302, { Location: location });
  response.end();
}

async function handlePageRequest(
  request: IncomingMessage,
  response: ServerResponse,
  pathname: string,
): Promise<void> {
  if (request.method !== 'GET') throw new HttpError(404, 'Page not found.');

  if (pathname === '/assets/app.css') {
    return sendFile(response, join(publicDir, 'app.css'), 'text/css; charset=utf-8');
  }

  if (pathname.startsWith('/assets/')) {
    const asset = pathname.slice('/assets/'.length);
    if (browserFiles.has(asset)) {
      return sendFile(response, join(__dirname, 'browser', asset), 'text/javascript; charset=utf-8');
    }
  }

  const signedIn = hasSession(request);
  if (pathname === '/') {
    return redirect(response, signedIn ? '/workspace' : '/login');
  }

  const pageFile = pageFiles.get(pathname);
  if (!pageFile) throw new HttpError(404, 'Page not found.');

  // Browser navigation redirects to login. The API answers with a JSON 401 for the same missing session.
  if (pathname === '/login' && signedIn) return redirect(response, '/workspace');
  if (pathname !== '/login' && !signedIn) return redirect(response, '/login');

  return sendFile(response, join(publicDir, pageFile), 'text/html; charset=utf-8');
}

async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1');
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');

  if (request.method === 'GET' && pathname === '/health') {
    return sendJson(response, 200, { status: 'ready' });
  }
  if (pathname.startsWith('/api/')) {
    return handleApiRequest(request, response, pathname);
  }
  return handlePageRequest(request, response, pathname);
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
