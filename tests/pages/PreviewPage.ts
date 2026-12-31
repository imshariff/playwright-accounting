import type { Locator, Page } from '@playwright/test';

export class PreviewPage {
  private readonly page: Page;
  readonly heading: Locator;
  readonly details: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Invoice preview' });
    this.details = page.getByRole('main').locator('dl');
  }

  async close(): Promise<void> {
    await this.page.close();
  }
}
