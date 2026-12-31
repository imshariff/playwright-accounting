# Start here — Playwright with TypeScript

Follow these 15 short lessons in order. Each lesson is a real test in this repository.

| Module | Lessons |
| --- | --- |
| [1. Write and debug a UI test](#module-1-write-and-debug-a-ui-test) | 01–02 |
| [2. Understand the framework](#module-2-understand-the-framework) | 03–12 |
| [3. Run and explain the suite](#module-3-run-and-explain-the-suite) | 13–15 |

First complete the [setup](README.md#first-run-in-vs-code). In VS Code press Ctrl+P, type `01-login` and open that file. The number `01-02` means lesson 01, case 02. The numbers guide your learning; every test runs independently.

Use **Run Test** beside the test name. Select Chromium for UI practice. F9 sets a breakpoint, and **Debug Test** runs with the debugger. Undo your practice edits after each exercise.

## Module 1. Write and debug a UI test

### 01 Sign in

**Open** [01-login.ui.spec.ts](tests/01-login.ui.spec.ts) → [LoginPage.ts](tests/pages/LoginPage.ts) → [demoCredentials](demo/contracts.ts). Read only 01-01 first.

The test creates a page object using `new LoginPage(page)`. It opens the login screen, enters a wrong password and checks the error. In 01-02, it signs in and out. The ledger means the list of invoices and payments.

**Try** — Select `signIn` in the test and press F12. See the three Playwright calls inside it. Change the expected error, run `npm run test:first`, then undo.

| Code | Who provides it? |
| --- | --- |
| `test`, `page`, `expect` | Playwright |
| `LoginPage`, `open()`, `signIn()` | Our page object |
| `getByLabel()`, `fill()`, `click()`, `toHaveText()` | Playwright |
| `class`, `new`, `constructor`, `this`, `async`, `await` | JavaScript language, used in TypeScript |

**Interview** — Why use POM? “My tests describe the scenario. Page objects keep locators and browser actions in one place. When a field changes, I update its page object.”

- [ ] I can follow both the action and the assertion.

### 02 Create an invoice

**Open** [02-invoice.ui.spec.ts](tests/02-invoice.ui.spec.ts) → [InvoicePage.ts](tests/pages/InvoicePage.ts) → [InvoiceInput](demo/contracts.ts). Run `npm run test:invoice`.

The subtotal is the amount before tax. $125 at 7.5% gives $9.38 rounded tax and $134.38 total.

Read the three numbered comments. All browser actions come from our page classes. The test contains the expected amounts.

#### Follow the code in both directions

| Select in the test and press F12 | What you will find |
| --- | --- |
| `InvoicePage` in `new InvoicePage(page)` | [InvoicePage.ts](tests/pages/InvoicePage.ts). Read the constructor. |
| `enterInvoice` | Same file, method `enterInvoice`. It fills reference, customer, subtotal and chooses the tax code. |
| `reference` in `this.reference.fill(...)` | Property declaration. Find `this.reference = form.getByLabel('Invoice reference')` in the constructor. |
| `saveInvoice` | Same file, method `saveInvoice`. Its Playwright click submits the form. |
| `invoiceTotal` | Same file, method `invoiceTotal`. It finds the row by reference and selects the total column. |
| `toHaveText` | Playwright's assertion, which may open a `.d.ts` type file. Return to the test to see the expected value. |

**Go back** — In InvoicePage.ts select the method name `enterInvoice`. Press Shift+F12 (Find All References). Choose the call in 02-invoice.ui.spec.ts. Repeat for `invoiceTotal`. Alt+Left returns to the previous location.

**Try** — Break at `await invoicePage.enterInvoice(...)`. Debug 02-01. F11 enters our method, F10 runs the next line, Shift+F11 returns.

#### Read the TypeScript

- `constructor(page: Page)` runs when you use `new`. Like a Java constructor, it stores the supplied tab. `this.page` means the tab belonging to this object. The locators are prepared here; no browser action has run yet.
- `invoice: InvoiceInput` says which fields the argument must contain. The four values are visible in the test. `readonly` prevents replacing a locator property.
- `async enterInvoice(...): Promise<void>` returns a promise of completion. `await` waits for it before saving. `invoiceTotal(...): Locator` is synchronous and returns a locator. The awaited assertion retries until the value matches.
- `async ({ page }) => { ... }` is a test function. The arrow defines the function and the braces around `page` take the supplied tab out of the fixture object.
- `test.afterEach(...)` appears above the test because it is registered first. It runs last, even if the test fails. It clears the demo's session.

**Interview** — Where do assertions belong? “Business assertions stay in my tests. Page methods perform actions or return locators. I can see exactly what each case expects.”

- [ ] I can write this test without help and follow each method.

## Module 2. Understand the framework

### 03 Send API requests

**Open** [03-login.api.spec.ts](tests/03-login.api.spec.ts). 03-01 checks a guest. 03-02 signs in, reads the session, signs out and checks access again.

**Try** — Run `npm run test:api -- --grep 03-02`. Predict the four HTTP status codes (201, 200, 204, 401). `request` is Playwright's built-in API fixture. The same client keeps its cookies.

**Interview** — Why check the response body as well? “A successful status alone cannot prove that the correct data was returned.”

- [ ] I can write a POST, GET and DELETE with assertions.

### 04 Test several tax values

**Open** [04-invoices.api.spec.ts](tests/04-invoices.api.spec.ts) → [fixtures.ts](tests/fixtures.ts) → [createInvoiceViaApi.ts](tests/createInvoiceViaApi.ts).

The custom `api` fixture signs in and supplies a Playwright API client. Read the list of taxCases at the top. On the first loop iteration, `taxCase.subtotal` is '125.00', `taxCase.taxCode` is STANDARD and expected tax is 938 cents. The second row rounds 1.5 cents to 2. Each row registers an independent test (04-01 through 04-04).

04-05 checks duplicate references. 04-06 checks invalid decimal places.

**Try** — Copy the first row, use ID 04-07, subtotal '0.07' and expected subtotal/tax/total cents 7, 1, 8. Run `npm run test:api -- --grep 04-07` then undo.

**Interview** — Why data-driven? “One test body covers multiple inputs and independent expected values. Each row gets its own result.”

- [ ] I can add a tax case without modifying the loop.

### 05 Combine API setup with POM

**Open** [05-invoices.ui.spec.ts](tests/05-invoices.ui.spec.ts) → [fixtures.ts](tests/fixtures.ts) → [InvoicePage.ts](tests/pages/InvoicePage.ts) → [createInvoiceViaApi.ts](tests/createInvoiceViaApi.ts).

Execution order for 05-01:

1. Playwright creates a browser tab.
2. The custom `invoicePage` fixture calls `signIn(page.request)` and creates `new InvoicePage(page)`.
3. `await use(invoicePage)` hands that object to the test. The test creates an invoice through the API and corrects a duplicate through the UI.
4. The fixture's `finally` signs out.

F12 on the fixture name can land on the type. Search for `invoicePage: async` in fixtures.ts to see its body. `base.extend` and `use` come from Playwright.

**Try** — Debug 05-01. Break inside the fixture before `use`, then inside `createInvoiceViaApi` and `saveAndGetResponse`. The API setup helper calls POST and checks 201. In `saveAndGetResponse`, `Promise.all` starts the response listener before Save. `const [response]` takes the first result of the array. F12 on `saveInvoice` finds the click.

05-02 uses the same fixture to search by customer. The helper is a standalone `function`. Class methods use no `function` keyword.

**Interview** — Why `page.request`? “It shares the browser's cookies, so the invoice appears in the signed-in browser. The standalone request fixture has its own cookies.”

- [ ] I can explain fixture setup, test and cleanup.

### 06 Verify payment through the API

**Open** [06-payments.api.spec.ts](tests/06-payments.api.spec.ts). 06-01 tries matching before payment, records payment twice and checks the saved match.

**Try** — Inspect `{ ...invoice, status: 'Paid' }`. Spread copies the invoice fields and changes status. Compare the two PUT replies.

**Interview** — What is idempotency? “Repeating the same operation leaves the same saved state.”

- [ ] I can explain Open, Paid and Reconciled.

### 07 Handle a confirmation and drag an item

**Open** [07-payments.ui.spec.ts](tests/07-payments.ui.spec.ts) → [InvoicePage.ts](tests/pages/InvoicePage.ts).

**Try** — Read 07-01, then F12 on `recordPayment` and `matchPayment`. The first sets a one-time dialog handler before clicking. The second uses `dragTo`. Run it and check the saved status.

**Interview** — Why accept the dialog before the click completes? “A native browser dialog blocks that action until it is accepted or dismissed.”

- [ ] I can find the Playwright APIs inside the two methods.

### 08 Work with iframes, Shadow DOM and network mocks

**Open** [08-tax.ui.spec.ts](tests/08-tax.ui.spec.ts) → [TaxSection.ts](tests/pages/TaxSection.ts). This section shares the workspace tab with InvoicePage.

**Try** — F12 on `chooseZeroTax` in 08-01. Then read `togglePolicy` in 08-02. Run 08-03 to see an auto-retrying assertion, and 08-04 to see `page.route` mock one 503 response. The network mock is test setup, so its fake status is visible in the test.

**Interview** — Why no fixed sleep? “Locators auto-wait for actions and web assertions retry. The iframe needs a frame locator. Open Shadow DOM supports normal role locators.”

- [ ] I can explain which case uses each technique.

### 09 Poll a report through the API

**Open** [09-report.api.spec.ts](tests/09-report.api.spec.ts).

**Try** — In 09-01, follow the ID from the POST reply to `expect.poll`. Check why the third invoice is excluded from the report.

**Interview** — Why poll GET? “A 202 says the job was accepted. I query that job until it finishes.”

- [ ] I can identify the wait condition and final checks.

### 10 Upload and download a file

**Open** [10-files.ui.spec.ts](tests/10-files.ui.spec.ts) → [DocumentsSection.ts](tests/pages/DocumentsSection.ts) → [invoices.csv](tests/data/invoices.csv).

**Try** — Run 10-01 and follow `importInvoices`. Then run 10-02 and follow `downloadInvoices`. The download is saved using `testInfo.outputPath`. Node's `readFile` reads the text and the third-party `csv/sync` parser reads quoted commas correctly.

**Interview** — Why start listening before clicking? “The download event could happen before I start waiting.”

- [ ] I can find where the browser uploads and downloads files.

### 11 Verify a CSV through the API

**Open** [11-files.api.spec.ts](tests/11-files.api.spec.ts) → [invalid-invoices.csv](tests/data/invalid-invoices.csv).

**Try** — Run 11-02. Identify the bad amount and the existing invoice that must remain. In [demo/ledger.ts](demo/ledger.ts), find `const [header, ...records] = rows`. Rest collects every row after the header (like `rows.slice(1)`).

**Interview** — Why check the list after a failed import? “The error alone cannot prove that no partial rows were saved.”

- [ ] I can verify both success (11-01) and failure (11-02).

### 12 Use tabs and storageState

**Open** [12-tabs.ui.spec.ts](tests/12-tabs.ui.spec.ts) → [InvoicePage.ts](tests/pages/InvoicePage.ts) → [PreviewPage.ts](tests/pages/PreviewPage.ts).

**Try** — In 12-01 follow `openPreview`. Construct the preview page object using the returned tab. In 12-02 find `storageState`, `newContext` and `finally`. Predict which tab requires login.

**Interview** — Tab vs context? “Tabs in the same context share cookies. New contexts start clean unless given saved state. Keep authentication state out of Git.”

- [ ] I can explain why the two manually created contexts are closed.

## Module 3. Run and explain the suite

### 13 Run tests independently and in parallel

**Open** [13-isolation.api.spec.ts](tests/13-isolation.api.spec.ts) → [playwright.config.ts](playwright.config.ts).

**Try** — Run `npm run test:chromium -- --workers=1`, then `npm run test:chromium -- --workers=2`. Compare times. In 13-01, see how two sessions use the same invoice reference with different customers.

**Interview** — Workers vs shards? “Workers run tests concurrently on one agent. Shards divide tests across separate runs. Each test needs independent data.”

- [ ] I can explain why this demo signs in separately for every test.

### 14 Debug a CI failure

**Open** [14-retry.spec.ts](tests/14-retry.spec.ts) → [retry config](playwright.retry.config.ts) → [Azure pipeline](azure-pipelines.yml) → [GitHub workflow](.github/workflows/playwright.yml) → [Dockerfile](Dockerfile).

**Try** — Run `npm run test:retry-demo`, then `npx playwright show-report playwright-report-retry`. Open the first failed attempt's trace. This lesson deliberately fails once and passes on retry with a fresh session.

| Topic | How the repo implements it |
| --- | --- |
| Local | Four workers, zero retries. Use `npm run report` for HTML. |
| CI | Two workers per project, one retry. A flaky main test fails the quality gate. HTML, JUnit, JSON and traces are uploaded. |
| Azure | One build job, four matrix test jobs. Available agents decide concurrency. The YAML publishes test results even on failure. |
| Docker | `docker build -t accounting-tests .` then `docker run --init --rm --shm-size=1g accounting-tests`. Runs four smoke checks using matching Playwright browsers and Node. |

**Interview** — How do you investigate a flaky case? “I open the trace, check the failing locator and requests, reproduce without retries and fix its cause.”

- [ ] I can show the first failed attempt and explain the CI design.

### 15 Complete a mock interview

**Open** [createInvoiceViaApi.ts](tests/createInvoiceViaApi.ts) → [InvoicePage.ts](tests/pages/InvoicePage.ts). Look at the [sample answer](tests/15-zero-tax.ui.spec.ts) only after trying it.

**Try** — On a practice branch, replace the body of 15-01. Save two invoices through the API. The first reference is INV-101 and its customer is ZERO-101. The second reference is ZERO-101, customer River Books, subtotal $80, tax code ZERO. Open the workspace and check the second row's customer, tax $0, total $80 and Open status. Run `npm run test:chromium -- --grep 15-01`.

**CI scenario** — API returns 201 but the UI is empty. Inspect cookies (did setup use page.request?), the GET response, current filters and the row locator.

**Interview** — Explain your framework. “Tests describe business scenarios. Page objects handle browser actions and locators. Fixtures manage login and cleanup. API setup makes UI tests faster, and CI runs independent browser projects with reports and traces.”

- [ ] I can do the coding task and explain the framework in one minute.

**Official references** — [Playwright POM](https://playwright.dev/docs/pom), [Best practices](https://playwright.dev/docs/best-practices), [Fixtures](https://playwright.dev/docs/test-fixtures), [API cookies](https://playwright.dev/docs/api/class-apirequestcontext), [Debugging](https://playwright.dev/docs/debug), [CI](https://playwright.dev/docs/ci), [Docker](https://playwright.dev/docs/docker), [VS Code navigation](https://code.visualstudio.com/docs/editing/editingevolved).
