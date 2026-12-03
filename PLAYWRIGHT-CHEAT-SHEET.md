# Playwright interview cheat sheet

Use the first two columns to recall the syntax and the last column to find a runnable example. The learning guide lists every exact test title with its expected result. [UI test index](PLAYWRIGHT-LEARNING-GUIDE.md#step-5-practice-the-ui-flows) · [API test index](PLAYWRIGHT-LEARNING-GUIDE.md#step-6-practice-the-same-business-rules-through-http)

## Start here

```bash
npm run check
npm test -- --project=chromium --grep "Dropdown and web table"
npm test -- --project=api --grep "POST CSV"
npm run report
```

In VS Code Testing, search for the same title text. Set a breakpoint in the spec or page object and choose **Debug Test** to see the action, wait, and assertion in order.

## Find elements and act on them

| Syntax | Purpose | Practice in this repo |
| --- | --- | --- |
| `await page.goto('/workspace')` | Navigate using the configured base URL. | [WorkspacePage.open](tests/pages/workspace.page.ts) |
| `page.getByRole('button', { name: 'Sign in' })` | Find a control by its accessible role and name. Use `getByRole('alert')` for an error shown on the page. | [Login page](tests/pages/login.page.ts) |
| `page.getByLabel('Customer')` | Find a field by its label. | [Invoice form](tests/pages/workspace/invoice-form.ts) |
| `rows.filter({ has: referenceCell })` | Find the web table row that contains the exact reference cell. | [InvoiceTable.invoiceRow](tests/pages/workspace/invoice-table.ts) |
| `await field.fill('125.00')` and `await button.click()` | Enter a value and use a control. Await each action before a dependent step. | [Invoice form](tests/pages/workspace/invoice-form.ts) · [Dropdown and web table](tests/ui/invoices.spec.ts) |
| `await taxCode.selectOption('STANDARD')` | Choose a value from a native dropdown. | [Dropdown and web table](tests/ui/invoices.spec.ts) |
| `await label.hover()` | Move over a control to show its tooltip. | [Tooltip, checkbox, and search](tests/ui/ledger-filters.spec.ts) |
| `await box.check()`, `await box.uncheck()` | Set a checkbox to a known state. Use `await searchInput.clear()` to clear a search term. | [Ledger filters](tests/ui/ledger-filters.spec.ts) |
| `await button.press('Enter')` | Use a keyboard key on the selected control. | [Match with Enter](tests/ui/payments.spec.ts) |
| `await source.dragTo(target)` | Drag one element to a drop target. The payment test starts above the card's embedded button. | [Confirm dialog and drag and drop](tests/ui/payments.spec.ts) |
| `page.frameLocator('iframe[title="Tax rate guide"]')` | Scope a locator inside an iframe. | [InvoiceForm.chooseTaxRateInFrame](tests/pages/workspace/invoice-form.ts) |
| `section.getByRole('button', { name: 'Calculation policy' })` | Locate the toggle inside an open shadow root. | [Shadow DOM toggle](tests/ui/tax-widgets.spec.ts) |
| `await fileInput.setInputFiles(csvFiles.validImport)` | Put the file on the input before clicking Import. | [Upload with setInputFiles](tests/ui/documents.spec.ts) |
| `await page.reload()` | Load the page again and check that a payment was saved. | [Payment after reload](tests/ui/payments.spec.ts) |

## Wait and verify

| Syntax | Purpose | Practice in this repo |
| --- | --- | --- |
| `await expect(heading).toBeVisible()` | Wait for the expected element to appear. `toBeHidden()` checks a hidden or absent element. | [Sign-in](tests/ui/authentication.spec.ts) · [Shadow DOM](tests/ui/tax-widgets.spec.ts) |
| `await expect(message).toHaveText('Tax report ready.')` | Retry a text check until the page reaches the expected state. | [Tax report](tests/ui/tax-report.spec.ts) |
| `await expect(row).toContainText(customer)` | Check that a row contains the expected text. | [Duplicate reference recovery](tests/ui/invoices.spec.ts) |
| `await expect(row).toHaveCount(0)` | Wait for the locator to match zero elements. | [Ledger filters](tests/ui/ledger-filters.spec.ts) |
| `await expect(taxCode).toHaveValue('ZERO')` | Check the selected value on the parent form after the iframe action. | [iframe selection](tests/ui/tax-widgets.spec.ts) |
| `await expect(button).toHaveAttribute('aria-expanded', 'true')` | Check the expanded state of a toggle. | [Shadow DOM](tests/ui/tax-widgets.spec.ts) |
| `await expect(page).toHaveURL(/login$/)` | Wait for the expected navigation. | [Protected-page redirect](tests/ui/authentication.spec.ts) |
| `page.waitForResponse(predicate)` | Listen for the request response that matters. The invoice test matches the POST method and path. | [Invoice creation](tests/ui/invoices.spec.ts) |
| `page.waitForEvent('dialog')` | Capture a native dialog. Use `dialog.type()`, `dialog.message()`, then `accept()` or `dismiss()`. Resolve it to let the click finish. | [InvoiceTable.answerPaymentDialog](tests/pages/workspace/invoice-table.ts) |
| `page.context().waitForEvent('page')` | Catch the new tab in the current session. Verify what it displays, then close it. | [New tab popup](tests/ui/browser-contexts.spec.ts) |
| `page.waitForEvent('download')` | Catch the file download. Use `suggestedFilename()` and `saveAs(testInfo.outputPath(...))` before checking file contents. | [CSV download](tests/ui/documents.spec.ts) |
| `page.route(pattern, handler, { times: 1 })` | Control one request. Here `route.fulfill` returns 503 and the next action reaches the real service. | [Report after a 503](tests/ui/tax-report.spec.ts) |

The event listener goes first in the array, so it is active when the click happens. `Promise.all` waits for both results. `[file]` keeps the first result.

```ts
const [file] = await Promise.all([
  page.waitForEvent('download'),
  workspace.documents.downloadLink.click(),
]);
```

A form alert is visible page content and has a locator. A native confirm dialog pauses the page until it is accepted or dismissed. A new tab gives the test a separate `Page` in the browser context.

## API, fixtures, and run evidence

| Syntax | Purpose | Practice in this repo |
| --- | --- | --- |
| `request.post(path, { data })`, `request.get(path)`, `request.put(path)`, `request.delete(path)` | Send HTTP requests through an `APIRequestContext`. The client keeps the routes in one place. | [AccountingApi](tests/api/accounting-api.ts) |
| `expect(response.status()).toBe(201)` and `expect(await response.json()).toMatchObject(expected)` | Check the status and the response fields. Read `response.headers()` when the header is part of the contract. | [Invoice API](tests/api/invoices.spec.ts) · [CSV API](tests/api/documents.spec.ts) |
| `await expect.poll(readStatus).toBe('ready')` | Repeat the state check until a job is ready within the timeout. The tax test reads the same job ID each time. | [Tax job API](tests/api/tax-report.spec.ts) |
| `base.extend<Fixtures>({ ... })` and `await use(resource)` | Add typed test setup. Open the test session, let the test use it, then clean up in `finally`. | [Fixtures](tests/fixtures.ts) |
| `test.beforeEach(async ({ signedIn }) => { ... })` | Prepare a starting invoice for each CSV import case in the group. | [CSV import hook](tests/ui/documents.spec.ts) |
| `await page.context().storageState()` and `await browser.newContext({ baseURL, storageState })` | Save session cookies in memory and restore them in a new context. Close that context in `finally`. | [Restore sign-in](tests/ui/browser-contexts.spec.ts) |
| `await test.step('Check the result', async () => { ... })` | Give a group of actions or checks a readable name in the report. | [Invoice steps](tests/ui/invoices.spec.ts) |
| `await testInfo.attach(name, { path, contentType })` | Add evidence to a test report. The invoice test attaches screenshot bytes with `body`, and the download test attaches a file with `path`. | [Screenshot](tests/ui/invoices.spec.ts) · [CSV attachment](tests/ui/documents.spec.ts) |

## Shards, retries, and reports

- **Worker.** Runs tests in parallel within one run. Try `npm test -- --project=chromium --workers=2`.
- **Shard.** Runs one part of the test list. Try `npm test -- --project=chromium --shard=1/2` and the matching `--shard=2/2` in separate runs. Each has eight different UI scenarios in this repo.
- **Retry.** Runs a failed test again with fresh test setup. `npm run test:retry-demo` is a separate exercise with one intentional failure, one passing retry, and a trace from the failure.
- **Reports.** `npm run report` opens the regular HTML report. `reports/junit.xml` holds CI results, and `reports/run-summary.json` lists test outcomes and attempts. Open a failure trace with `npx playwright show-trace <path-to-trace.zip>`.

## TypeScript in one minute

- `async` methods return a promise. `await` waits for the action or request before the next dependent line.
- `Promise<void>` means the caller waits for completion and receives no result value. `Promise<APIResponse>` resolves to a response you can check.
- A `constructor` prepares a new page object with its page and locators. `readonly` keeps those locator references fixed.
- `Partial<InvoiceInput>` lets `newInvoiceData` accept a few overrides. `Pick<InvoiceInput, ...>` gives `fillInvoiceFields` only the fields it uses.
- An array or object pattern such as `const [file]` or `const { workspace } = signedIn` pulls out the named part you need.

In an interview, describe the **setup**, the **action**, the **wait**, the **check**, and the **cleanup**. For example, the invoice spec opens its own session, selects tax, listens before clicking Save, checks the HTTP response and visible table, then releases the session.
