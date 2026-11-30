export function accountingPort(): number {
  const port = Number(process.env.ACCOUNTING_PORT ?? '4173');
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('ACCOUNTING_PORT must be an integer between 1024 and 65535.');
  }
  return port;
}
