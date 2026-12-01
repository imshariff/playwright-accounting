# Learn Playwright and TypeScript with Ledger Lab

This guide follows the `playwright-accounting` repository at commit `18b6703`. File paths start at the repository root. In VS Code on Windows, press **Ctrl+P** and type a path to open that file. [Repository at this revision](https://github.com/imshariff/playwright-accounting/tree/18b67039fec51e88bd9b584a8de7eea2679d83ae)

## What to learn first

| Priority | Topics |
| --- | --- |
| **Must learn first** | `async` and `await`, typed test data, locators, actions, web-first assertions, page objects, per-test fixtures, HTTP requests and responses, test isolation, and reading a failure trace. |
| **Practice next** | Dropdowns, filtering, native dialogs, keyboard actions, drag and drop, iframes, open Shadow DOM, tabs, cookies, upload and download, API polling, and a one-time network stub. |
| **Learn after running the suite** | Browser projects, workers, retries, GitHub Actions, the custom reporter, and how the demo serves pages and calculates tax. |

## Step 1. Use your existing VS Code setup

Open the folder containing `package.json`, `tsconfig.json`, and `playwright.config.ts`. Use Node.js 24 and keep your existing Playwright extension. Check the repository from the VS Code terminal.

```bash
node --version
npm run check
npm test -- --list
```

The check runs TypeScript and lint. Test discovery should list **62 cases** across the four configured projects. If package imports are unresolved, use **Tasks: Run Task → Install and check project**. The terminal equivalent is `npm ci --include=dev` followed by `npm run check`. In Windows PowerShell, use `npm.cmd` if script execution blocks `npm.ps1`. If VS Code still shows fixture type errors, choose **TypeScript: Select TypeScript Version → Use Workspace Version**, then restart the TypeScript server from the Command Palette.

If a test reports a missing Chromium executable, run `npx playwright install chromium`. Use `npx.cmd` in PowerShell if it blocks `npx.ps1`. Add the other browser engines when you reach the full suite in Step 7.

**Checkpoint.** `npm run check` passes and test discovery lists `api`, `chromium`, `firefox`, and `webkit`.

## Step 2. Read and debug one browser test

Open `tests/ui/invoices.spec.ts` and find **creates a taxable invoice and shows the calculated totals**. This is the best starting point because it connects a spec, test data, a fixture, a page object, an API request, and a report.

```bash
npm test -- tests/ui/invoices.spec.ts --project=chromium --grep @smoke
npm run report
```

1. `invoiceDraft({ subtotal: '125.00' })` creates input with a unique reference and default customer and tax code.
2. Playwright supplies `page` and runs the `signedIn` fixture. The fixture signs in through `page.request`, so the browser shares its session cookie.
3. `workspace.open()` opens the workspace. `invoiceForm.fillDetails(draft)` fills the reference, customer, and subtotal. The test selects the tax option separately with `selectOption`.
4. The test starts `waitForResponse` before clicking Save. The predicate matches the invoice POST. `Promise.all` waits for both the click and the response.
5. The test checks status **201** and the visible row. A standard invoice for **$125.00** has **$9.38** tax and a **$134.38** total.
6. `testInfo.attach` adds the screenshot to the report. The fixture signs out after the test.

Set a breakpoint on the first `fill` call in `tests/pages/workspace/invoice-form.ts`. In VS Code Testing, select Chromium and choose **Debug Test** on the taxable invoice test. Inspect `input.reference` and step through the three awaited actions.

**Checkpoint.** Explain why the page has a session before navigation, why the response listener starts first, and what the final row proves.

## Step 3. Trace the architecture

```text
npm test → Playwright config → chosen project and spec
           └─ starts the demo and waits for GET /health

UI spec → signedIn fixture → WorkspacePage → workspace components → browser
          └─ AccountingApi with page.request shares the browser cookie

API spec → api fixture → AccountingApi with its own request context

Browser or API client → demo/server.ts → demo/api.ts → session's Ledger
Spec ends → fixture signs out
Run ends → reports saved and demo stopped
```

- **Spec** means the test file. It owns the business steps and expected result. `test.step` gives those steps names in the report.
- **Page objects** group selectors and actions for a page. The workspace has section objects because the invoice form, ledger, and tax panel each have their own controls. The spec can click or assert against a named locator directly.
- **Fixtures** prepare and clean up resources for a test. The `api` fixture uses Playwright's standalone `request`. The `signedIn` fixture gives you `api` and `workspace` with one shared session. Guest login tests use the built-in page so they can test the login form itself.
- **The HTTP client** wraps routes and returns a response. The spec decides which status, headers, and body to check. Its `seedInvoice` helper checks 201 immediately so later steps start with valid data.
- **The demo** creates one in-memory ledger per session. This lets workers and retries use the same demo credentials while keeping their records separate. The rates and records are for practice.

Read `tests/fixtures.ts` with one spec open. The code before `await use(...)` sets up the resource. Playwright runs the test during `use`. The `finally` block signs out after it finishes, including on a failed assertion.

## Step 4. Learn the TypeScript used here

| **Must learn** | Read this example | How to explain it |
| --- | --- | --- |
| `import type` | `import type { Locator, Page }` in a page object | Bring in names that TypeScript uses to check your code. The compiler erases this import when it produces JavaScript. |
| `const`, object fields, and destructuring | `const { api, workspace } = signedIn` in a UI spec | Take two named properties from the fixture and use them as local variables. |
| `async`, `await`, and `Promise<T>` | `fillDetails(...): Promise<void>` and `createInvoice(...): Promise<APIResponse>` | An async operation completes later. Await it before the next dependent step. `void` means the method returns no result value. |
| Interfaces and unions | `InvoiceInput`, `TaxCode`, and `InvoiceStatus` in `demo/contracts.ts` | An interface describes object fields. A union limits a value to allowed choices, such as `'STANDARD'\| 'ZERO'`. |
| Classes and locator fields | `WorkspacePage` and `InvoiceForm` | The constructor sets up the object. A `readonly` field keeps the same locator reference. Playwright finds the current element when the locator is used. |
| Optional fields and object spread | `invoiceDraft(overrides: Partial<InvoiceInput> = {})` | Callers can override a few fields. `...overrides` applies them over the defaults and returns a draft for that test. |
| Choosing fields with `Pick` | `InvoiceForm.fillDetails` | The method takes the reference, customer, and subtotal. The test chooses whether to use the dropdown or the iframe for tax. |
| Narrowing and runtime checks | Ready and pending `TaxJob` in `demo/contracts.ts` | Checking `job.status === 'ready'` tells TypeScript the job has a report. A cast like `as TaxJob` describes the expected shape. Assertions verify what the server actually sent. |

**Practice:** Open `tests/data/invoices.ts` on a practice branch. Add a standard invoice with subtotal `'0.07'`. Its expected subtotal, tax, and total are **7, 1, and 8 cents**. Run `npm test -- --project=api tests/api/invoices.spec.ts --grep @tax`. Explain where the expected amount came from.

## Step 5. Practice the UI flows

Run one file at a time with `npm test -- --project=chromium <spec-path>`, replacing `<spec-path>` with a path from this table. Use **Debug Test** or the HTML report when you want to see the steps.

| File | What to follow | Playwright methods and interview focus |
| --- | --- | --- |
| `tests/ui/authentication.spec.ts` | Guest opens login → fills credentials → sees workspace → signs out → protected page redirects. A second case checks invalid credentials. | `getByLabel`, `fill`, `click`, `toHaveURL`, `toHaveText`. Demonstrate the real login path. |
| `tests/ui/invoices.spec.ts` | Create a taxable invoice and check totals. Submit a duplicate, then edit only the reference and save. | `selectOption`, `waitForResponse`, focused row locators, confirmation, and screenshot attachment. |
| `tests/ui/ledger-filters.spec.ts` | Seed an open and a paid invoice → show the help tooltip → include paid invoices → search by customer → clear search and uncheck the filter. | `hover`, `check`, `fill`, `clear`, `uncheck`, and visible or absent rows. |
| `tests/ui/payments.spec.ts` | Create an open invoice → dismiss and accept the confirm dialog → verify paid state → drag the card to Matched payments → reload and check Reconciled. The second case matches a paid invoice with Enter and reads the saved state through the API. | `waitForEvent('dialog')`, `accept`, `dismiss`, `dragTo`, `reload`, and `press('Enter')`. Explain both the action and persistence check. |
| `tests/ui/browser-contexts.spec.ts` | Preview an invoice in a new tab. Restore saved session state in a new context, then confirm a fresh guest context redirects to login. Close the contexts. | `context().waitForEvent('page')`, `storageState`, `browser.newContext`, and cookie isolation. |
| `tests/ui/documents.spec.ts` | Import valid and invalid CSVs. Download an invoice export, save it to this test's folder, and check the parsed rows. | `beforeEach`, `setInputFiles`, `waitForEvent('download')`, `saveAs`, `testInfo.outputPath`, and report attachments. |
| `tests/ui/tax-widgets.spec.ts` | Choose zero-rated tax inside an iframe, check the parent form, then press Enter to save. Expand and collapse the tax policy in an open shadow root. | `frameLocator`, `toHaveValue`, keyboard submission, role locators through open Shadow DOM, and `aria-expanded`. |
| `tests/ui/tax-report.spec.ts` | Generate and verify a real report. In a second test, show an alert for one 503 response, then click Generate again and check the real result. | Web-first waiting for ready text and `route.fulfill` with `times: 1` for reliable error testing. |

Now run the complete payment journey by itself.

```bash
npm test -- --project=chromium tests/ui/payments.spec.ts --grep "open through paid"
```

**Checkpoint.** Explain each action and how you know it worked. After matching the payment, the reload checks that the state is saved. The checkbox is enabled again after reload because it is a page filter.

## Step 6. Practice the same business rules through HTTP

Run `npm run test:api`. It uses Playwright's HTTP request client and needs no browser. Start with `tests/api/payments.spec.ts` and compare its steps with the browser journey.

| File | Requests and checks | Interview focus |
| --- | --- | --- |
| `tests/api/session.spec.ts` | Check 401 as a guest. Sign in for 201, verify `HttpOnly`, read the session, log out for 204, and check 401 again. Create the same invoice reference in two cookie jars. | Authentication, cookie lifetime, and test isolation. |
| `tests/api/invoices.spec.ts` | POST taxable, rounding-boundary, and zero-rated drafts. Check returned cents. A duplicate returns 409. Invalid precision returns 422, then a lookup returns 404. | Table-driven tests and negative cases that check state as well as status. |
| `tests/api/payments.spec.ts` | Create an invoice. Reconcile too early for 409. Repeat the payment PUT and check the result stays Paid. Reconcile and read back Reconciled. | State transitions and idempotence, meaning a repeat of the same request yields the same saved state. |
| `tests/api/documents.spec.ts` | POST CSV and verify two imported rows. GET the export and check status, attachment headers, and parsed data. For an invalid row or a duplicate, verify the ledger has no partial batch. | Headers and payload, CSV parsing, and atomicity. |
| `tests/api/tax-report.spec.ts` | Start a tax job for 202 and save its ID. Add a later invoice. Poll the job GET until ready, then verify the report covers the original two. | Asynchronous workflows, bounded polling, and snapshot behavior. |

**Checkpoint.** Explain why a 200 or 201 alone is weak evidence. Give one example of checking the response body and one of making a follow-up request to prove the stored result.

## Step 7. Run the matrix and investigate a failure

On Windows or macOS, run `npm run browsers` if you still need the configured browser engines. On supported Linux distributions, use `npx playwright install --with-deps chromium firefox webkit`. Then run the suite.

```bash
npm run test:smoke
npm test
npm run report
```

The smoke set runs four cases. The full run executes **14 API cases** plus **16 UI scenarios on each of three browsers**. The config starts a fresh demo on port 4173 and waits for the health endpoint. If you started `npm run demo` in another terminal, stop it first or use a different `ACCOUNTING_PORT` for the test run.

- **Must learn.** Open the HTML report and find the first broken step. A locator assertion such as `toHaveText` checks repeatedly until it sees the expected state or reaches its timeout. For a response, dialog, tab, or download, start listening before the action that triggers it.
- **Practice a trace.** Run `npm run test:retry-demo`, then `npx playwright show-report playwright-report-retry`. The first attempt deliberately fails after saving an invoice. The retry opens a fresh ledger, saves the same reference, and passes. Compare the worker indices in `reports/retry-demo.json`.
- **Read CI.** The workflow checks types, lint, and the build on Windows and Ubuntu. It then runs the API and the three browsers in separate Ubuntu jobs. Each test job uploads its own reports. The normal suite uses zero retries locally and one in CI. A test that passes only on retry still fails the regular CI gate.

Use `playwright-report/` for step details and attachments, `reports/junit.xml` for test results in XML, and `reports/run-summary.json` for each attempt and worker. Failed UI attempts retain screenshots and traces under `test-results/`. Open an individual trace with `npx playwright show-trace <path-to-trace.zip>`.

## Step 8. Explain the framework in an interview

| Question | Answer to practice |
| --- | --- |
| What runs when you execute `npm test`? | Playwright reads the config, starts the demo, chooses projects, creates the fixtures needed for each test, and runs the specs. Then it cleans up resources, saves the reports, and stops the demo. |
| Why use page objects and named steps? | Page objects keep element lookup in one place. Named steps keep business actions and results easy to read and debug. |
| Why did the test use API setup? | Creating data through the API is fast. The `signedIn` fixture shares cookies between its API client and browser, so the browser sees the seeded records. Separate authentication tests still exercise actual sign-in. |
| How do you choose a wait? | Use a locator assertion for changing UI text, an event listener for a download or response, and `expect.poll` for a changing API status. Resolve a native dialog while the click is pending. |
| How does a test stay isolated in parallel? | Every test starts with its own context and session ledger. The fixture signs out in `finally`. Individual output folders prevent downloaded files from overwriting each other. |
| What is the difference between a tab and a context? | Tabs within a context share cookies. A fresh context has its own cookie jar. The storage-state exercise shows how to initialize that jar from an existing session. |
| How would you investigate a flaky test? | Read the earliest failure, inspect the trace and network, and repeat the test with retries disabled. Check the locator, wait condition, or shared state that could explain the failure. |
| How would you test a server error that rarely happens? | Make one request return a known error, verify the message, then verify recovery through the real server. The report test does this with a one-time 503. |
| Which cases need UI and which need API coverage? | Use the UI for analyst interactions and feedback. Use the API for precise checks on response contracts, rounding, invalid input, and stored state. The payment tests show both views of the same business rule. |

**Practice a one-minute answer.** “This project tests a local accounting app through browser and API projects. A fixture gives every test its own session. Specs show the workflow and assertions, page objects group locators, and the API client wraps HTTP requests. I use named steps and traces to debug failures. For example, the payment test creates an invoice, confirms payment, reconciles it, and reloads the page to prove the status was saved.”

## File and class reference

The UI and API tables in Steps 5 and 6 cover every regular spec. Use the tables below when you want to find the supporting code or a specific method.

### Test code you will read often

| File | Class, method, or concept |
| --- | --- |
| `tests/fixtures.ts` | Extends Playwright's test with `api` and `signedIn`. `withSignedInApi` signs in, gives the test its resource through `use`, and signs out in `finally`. |
| `tests/api/accounting-api.ts` | `AccountingApi` holds one request context. `signIn`, `getSession`, and `signOut` handle sessions. `createInvoice`, `getInvoice`, and `listInvoices` handle invoice requests. `recordPayment` and `reconcile` change status. `importCsv` and `exportCsv` handle files over HTTP. `startTaxReport` and `getTaxJob` handle reports. `seedInvoice` creates test data and checks 201. |
| `tests/pages/login.page.ts` | `LoginPage.open()` navigates to login. `signIn(credentials)` fills both fields and clicks Sign in. `heading` and `error` let specs check the result. |
| `tests/pages/workspace.page.ts` | `WorkspacePage.open()` navigates to the workspace. The constructor uses the same page for all five section objects. The top-level object also exposes the heading and sign-out button. |
| `tests/pages/workspace/invoice-form.ts` | `InvoiceForm.fillDetails` fills three fields. `chooseRateInFrame` opens the rate guide and clicks a choice in the iframe. The spec uses the tax, subtotal, and Save locators for its chosen input path. |
| `tests/pages/workspace/invoice-ledger.ts` | `InvoiceLedger.row(reference)` finds an exact reference cell in the ledger. `previewLink` gets the link in that row. `recordPayment` listens for a confirm dialog, resolves it, and returns the captured prompt. Other locators expose the search and settled filter. |
| `tests/pages/workspace/reconciliation-panel.ts` | `ReconciliationPanel.unmatchedPayment` locates the card to drag. `matchButton` locates its keyboard control. `matchedPayment` locates the same reference in the destination group. |
| `tests/pages/workspace/documents-panel.ts` | `DocumentsPanel` exposes the file input, import button, download link, message, and error. The spec shows the upload and download actions directly. |
| `tests/pages/workspace/tax-panel.ts` | `TaxPanel` exposes Generate, feedback, totals, and the policy locators inside the open shadow root. |
| `tests/data/invoices.ts` | `invoiceDraft` builds fresh input. `taxCases` holds known expected cents for four cases. `csvFiles` finds the fixtures from the current file's directory. |
| `tests/data/files/invoices.csv` | Valid import with a quoted customer name and taxable and zero-rated rows. |
| `tests/data/files/invalid-invoices.csv` | One good row and one bad subtotal. Tests verify that the whole batch is rejected. |
| `tests/reporters/run-summary.ts` | `RunSummary.onBegin` saves the suite. `onEnd` records outcomes and individual attempts once retries have finished. |
| `exercises/retry.spec.ts` | Deliberately fails the first attempt and proves that the next worker can create the same reference in an empty ledger. |

### Demo app files to read after the tests

| File | What it shows |
| --- | --- |
| `demo/contracts.ts` | Shared types for credentials, invoice input and output, status, tax totals, and pending or ready jobs. |
| `demo/runtime.ts` | `accountingPort()` validates the port used by both the runner and server. |
| `demo/server.ts` | Starts the local HTTP server, serves the health check and browser pages, routes API calls, and maps errors to responses. |
| `demo/api.ts` | `hasSession` checks the session cookie. `handleApiRequest` handles login, logout, and the invoice, payment, CSV, and tax routes. |
| `demo/http.ts` | `HttpError` carries a status code. `readBody` checks the media type and size, `readJson` parses JSON, and `sendJson` sends a response. |
| `demo/ledger.ts` | `Ledger` keeps records per session. `buildInvoice` validates input and computes cents. `addInvoice`, `listInvoices`, and `getInvoice` manage invoices. `setInvoiceStatus` enforces payment order. `importCsv` stages the entire batch before saving it. `exportCsv`, `startTaxJob`, and `getTaxJob` expose the data and report snapshots. |
| `demo/browser/dom.ts` | `element<T>` finds a typed HTML element. `json<T>` calls the server and turns an HTTP error into a displayable message. `showError` and `currency` render readable text. |
| `demo/browser/login.ts` | Sends the login form to the session endpoint and shows errors or redirects to the workspace. |
| `demo/browser/workspace.ts` | `saveInvoice` submits the invoice form. `importInvoices` sends CSV text. `applyRateFromFrame` updates the tax field, and `signOut` returns to login. Startup loads the ledger before enabling writes. |
| `demo/browser/ledger.ts` | `refreshLedger` fetches records and keeps a newer refresh from being overwritten. `connectLedgerControls` sets up search, the settled filter, and dragging. Both ways to match a payment use the same endpoint. |
| `demo/browser/print.ts` | Reads the reference from the preview URL, fetches the invoice, and displays its details. |
| `demo/browser/rates.ts` | Sends the selected tax code to the parent form with `postMessage`. |
| `demo/browser/tax-policy.ts` | `TaxPolicy` creates an open shadow root and toggles policy text and `aria-expanded`. |
| `demo/browser/tax-report.ts` | `connectTaxReport` connects the Generate button. `waitForReport` polls the server job and displays the completed summary. |
| `demo/public/login.html` | Labelled inputs and an alert used by `LoginPage`. |
| `demo/public/workspace.html` | Named sections, forms, table, drop target, iframe, and status messages used by the workspace components. |
| `demo/public/print.html` | Preview heading and invoice values verified in the new tab. |
| `demo/public/rates.html` | The separate document containing the tax-rate buttons. |
| `demo/public/app.css` | Demo layout and presentation, including the tooltip and drag target styling. |

### Setup and runner files

| File | What to know |
| --- | --- |
| `package.json` | Lists Node requirements, npm scripts, and exact dependency versions. |
| `package-lock.json` | Records the dependency tree used by the lockfile install. |
| `.nvmrc` | Specifies Node 24 for local version managers and CI. |
| `tsconfig.json` | Uses strict TypeScript checking across the demo, tests, and configs. |
| `eslint.config.mjs` | Applies TypeScript and Playwright lint rules, including rules against focused or skipped tests and fixed sleeps. |
| `playwright.config.ts` | Defines the four projects, health check, timeouts, parallel workers, failure evidence, and reporters. |
| `playwright.retry.config.ts` | Gives the retry exercise its own project, retry policy, and output paths. |
| `scripts/build-demo.mjs` | Bundles the TypeScript server and browser scripts with esbuild. Playwright calls the demo script that uses this build. |
| `.github/workflows/playwright.yml` | Runs Windows and Ubuntu quality checks followed by four Linux test jobs and artifact uploads. |
| `.vscode/extensions.json` | Recommends Playwright and ESLint extensions in VS Code. |
| `.vscode/settings.json` | Points the editor to the project's TypeScript version. |
| `.vscode/tasks.json` | Defines install, check, combined setup, and run-all tasks. |
| `.gitignore` | Keeps dependencies, builds, reports, and saved authentication files out of Git. |
| `.gitattributes` | Sets consistent line endings for tracked text files. |
| `README.md` | Quick setup, commands, and the repository overview. |
| `WORKFLOW.md` | Repository reference for UI and API actions, failure diagnosis, and interview exercises. |
| `LICENSE` | MIT license for the framework and demo. |
