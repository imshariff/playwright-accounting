export function element<T extends Element = HTMLElement>(
  selector: string,
  root: Document | ShadowRoot | HTMLElement = document,
): T {
  const match = root.querySelector<T>(selector);
  if (!match) throw new Error(`Missing required element: ${selector}`);
  return match;
}

export async function json<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  // Fetch resolves on HTTP errors too, so turn the server's message into a form error.
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
      throw new Error(body.error);
    }
    throw new Error(`Request failed with HTTP ${response.status}.`);
  }
  return response.json() as Promise<T>;
}

export function showError(container: HTMLElement, error: unknown): void {
  container.textContent = error instanceof Error ? error.message : 'An unexpected error occurred.';
  container.hidden = false;
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function currency(cents: number): string {
  return usd.format(cents / 100);
}
