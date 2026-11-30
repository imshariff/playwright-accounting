import type { Page } from '@playwright/test';

export class PreviewPage {
  constructor(readonly page: Page) {}

  get heading() {
    return this.page.getByRole('heading', { name: 'Invoice preview' });
  }

  get details() {
    return this.page.getByRole('main').locator('dl');
  }
}
