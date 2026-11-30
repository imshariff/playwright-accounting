# playwright-accounting workflow and interview guide

Work from the root of the `playwright-accounting` repository. File paths in this guide refer to that folder. Ledger Lab is the included MIT-licensed tax and accounting app. It uses synthetic accounts, illustrative rates, and an in-memory ledger per session.

## Start in VS Code

1. Install Node.js 24 LTS and VS Code. Open the extracted project folder in VS Code and accept the recommended Playwright Test and ESLint extensions.
2. Run **Tasks: Run Task → Install and check project** in the Command Palette. The terminal equivalent is `npm ci --include=dev` followed by `npm run check`. The lockfile fixes dependency versions across machines. On Windows PowerShell, use `npm.cmd` if script execution blocks `npm.ps1`. Select **Use Workspace Version** from **TypeScript: Select TypeScript Version** in a TypeScript editor.
3. Run `npm run browsers` on Windows or macOS. On a supported Linux distro, run `npx playwright install --with-deps chromium firefox webkit` to install the browser engines and their system libraries. For the smoke set alone, install just Chromium.
4. Run `npm run check` and `npm run test:smoke`. The smoke set exercises authentication, invoice creation, and payment reconciliation across four fast tests.
5. Run `npm test` for the full suite. Open `npm run report` and expand the taxable invoice test to see business steps, the API exchange, and the attached screenshot.
6. In VS Code **Testing**, select Chromium and use **Debug Test** beside the taxable invoice test. Set a breakpoint inside `InvoiceForm.create` to follow the jump from a business step to the underlying locator action.

To explore manually, start `npm run demo` in a terminal and open `http://127.0.0.1:4173`. Sign in as `analyst@example.test` with `ledger-lab-demo`. Create a `125.00` USD standard invoice, preview it in a new tab, record a payment, and reconcile it. Import `tests/data/files/invoices.csv` through the CSV documents panel and generate a tax report.

Use Ctrl+C to release the port before running Playwright. For an independent run in Bash, use `ACCOUNTING_PORT=4174 npm test`. In PowerShell, set `$env:ACCOUNTING_PORT = '4174'` and run `npm test`. The server and Playwright configuration read the same port setting.

### Commands you can use while learning

| Goal | Command |
| --- | --- |
| List test names without starting the app | `npm test -- --list` |
| Run a single Chromium scenario by name | `npm test -- --project=chromium --grep "creates a taxable invoice"` |
| Pause in the Inspector | `npm test -- tests/ui/invoices.spec.ts --project=chromium --grep @smoke --debug` |
| See the browser run | `npm test -- tests/ui/integrations.spec.ts --project=chromium --headed` |
| Browse test timelines in UI Mode | `npm run test:ui` |
| Run browser-free API coverage | `npm run test:api` |
| Run all tax cases across the configured projects | `npm test -- --grep @tax` |
| Check one test repeatedly for timing problems | `npm test -- --project=chromium --grep "new tab" --repeat-each=10 --retries=0` |
| Use two independent shards in separate CI jobs | `npm test -- --project=chromium --shard=1/2` and `npm test -- --project=chromium --shard=2/2` |
| Check the lint and type rules | `npm run check` |

Running suites at the same time in one checkout can cause port or report conflicts. For independent local runs, use separate checkouts and a distinct `ACCOUNTING_PORT` for each. The CI jobs each have an independent filesystem and server.

## How the framework runs

### The app and test entry points

The normal test entry point is `npm test`, which invokes Playwright Test. `playwright.config.ts` starts `npm run demo` as a child process and waits for the HTTP health endpoint. The demo builds the Node server and browser scripts with esbuild. A separate `tsc --noEmit` check validates all TypeScript, since bundling and test transpilation can succeed even when a type check fails.

The `api` project selects `tests/api` and can run before browser installation. Chromium, Firefox, and WebKit all select `tests/ui`. Using the same specs for three engines tests common browser contracts and keeps expectations in one place.

The Node HTTP server in `demo/server.ts` registers the routes and issues an HTTP-only session cookie at sign-in. `demo/book.ts` owns invoice, import, payment, and tax report state. The browser renders accessible HTML, POSTs real data or CSV content, and renders the returned values. This keeps the app offline after the initial package and browser install, and makes its edge cases reproducible.

### A scenario from sign-in to evidence

1. Open `tests/ui/invoices.spec.ts` and find **creates a taxable invoice and shows the calculated totals**. Its arguments request the `accounting` fixture and Playwright's `testInfo`.
2. Playwright creates a fresh browser context for the test. `tests/support/fixtures.ts` uses the page's `APIRequestContext` to sign in. `page.request` shares cookies with the browser context, so the newly issued cookie is already present on the page's first navigation.
3. The spec creates a typed draft with `invoice({ subtotal: '125.00' })`. The factory supplies the reference, customer, and default tax code. Reading the test tells you which field matters to this behavior.
4. The spec calls `workspace.open()` and `workspace.invoices.create(draft)`. `WorkspacePage` composes page sections. `InvoiceForm` owns the form's locators and fills the inputs, selects the code, and clicks the Save button.
5. The test registers `waitForResponse` before it submits. The predicate checks both the route and HTTP method, so the wait ignores the GET that refreshes the ledger. The test verifies the POST status and then checks user-visible amounts with web-first locator assertions.
6. Ledger Lab parses decimal input to integer cents, applies the rate in basis points, rounds each invoice's tax, and returns the original reference and totals. The test compares the resulting cells with independently chosen values of `$125.00`, `$9.38`, and `$134.38`.
7. A screenshot is attached through `testInfo.attach`. The fixture signs out during teardown and Playwright closes the context. The HTML reporter displays the actions and the custom reporter records the final outcome and attempt details.

### Where new code belongs

| Layer | Put this code here | Reason |
| --- | --- | --- |
| Spec | Inputs that matter, business steps, and assertions about the outcome | Someone reviewing a test can read the scenario without tracking selector details. |
| Page or component object | Locators and interactions for a page or cohesive section | A revised button label, form structure, or frame selector has one place to change. |
| Fixture | Setup and cleanup with a defined lifetime | Tests request the state they need and Playwright manages teardown. |
| API client | HTTP method, route, encoding, and common setup operations | Reuse request mechanics while leaving contract expectations visible in the spec. |
| Test data | Factory defaults, expected tax examples, and static CSV fixtures | Inputs are reproducible and parallel workers can make independent changes. |
| Reporter | Aggregation of test outcomes and evidence metadata | Reporting extends the runner without changing test assertions. |
| Demo | Product validation, calculations, and browser rendering | The implementation under test lives outside the specification of expected results. |

A page object here is a TypeScript class that receives a Playwright `Page`. `WorkspacePage` passes that same `Page` to the section objects. A locator getter, such as `TaxPanel.policyButton`, returns a description of how to find an element. Playwright resolves that description when an action or assertion uses it. The row locator scopes a reference lookup to the ledger and matches an exact cell, so ordering and similarly named references can vary.

Specs use semantic locators such as `getByRole`, `getByLabel`, and scoped text. CSS selectors carry stable application identifiers for the iframe and individual report values. When a production UI has a stable machine identifier and weak user-visible semantics, agree on a `data-testid` with the UI team and use `getByTestId`.

### TypeScript patterns used in the code

| Pattern | Example in the project | How to read it |
| --- | --- | --- |
| `interface` | `InvoiceInput` in `demo/contracts.ts` | The object needs a reference, customer, subtotal string, and tax code. |
| String union | `TaxCode = 'STANDARD' \| 'ZERO'` | The compiler accepts either of those string values for a known tax code. |
| Parameter property | `constructor(private readonly page: Page)` | TypeScript creates the instance field and stores the constructor argument. The field is available inside the class. The readonly modifier preserves the original reference in typed code. |
| `Partial<T>` | `invoice(overrides: Partial<InvoiceInput>)` | A test can pass only the fields that matter. The spread applies those fields over a new object of defaults. |
| `Pick<T, ...>` | `InvoiceForm.enterDetails` | The method needs the three form fields. The iframe test selects the tax code separately. |
| `Promise<T>` and `await` | `AccountingApi.createInvoice` | A promise eventually yields a response. Use `await` before reading the response or proceeding to a dependent action. |
| Destructuring | `const { api, workspace } = accounting` | Give two fields from the fixture object short local names. |
| Discriminated union | `TaxJob` in `demo/contracts.ts` | Checking `status === 'ready'` tells the compiler the object has a `report` field. |
| `unknown` and narrowing | `createInvoice(input: unknown)` | HTTP input has to be checked at runtime before the server can trust field types and allowed values. |

A type assertion such as `(await start.json()) as TaxJob` describes what the caller expects. The assertions on HTTP status and response fields validate that expectation at runtime. For a larger public API, add runtime schema checks at the boundaries that need a full contract.

### Data, hooks, and parallel execution

The `api` fixture uses Playwright's standalone request fixture. It has its own cookie jar and launches zero browsers. The `accounting` fixture uses the page's request context. Use that fixture when a fast API seed needs to be visible to browser steps.

Both fixtures call `withSession` before `use(api)` and release the session in `finally`. A function given to `use` hands the resource to the dependent test. Work after `await use(...)` is teardown. Playwright creates fixtures only when a test or another requested fixture needs them. The browser can be shared in a worker while contexts and ledgers remain test-scoped.

The CSV import group uses a `beforeEach` hook to seed an existing invoice and open the workspace. The tax report spec uses an `afterEach` hook to attach the last URL when a test has an unexpected status. A worker-scoped fixture suits expensive reusable resources whose state can safely be shared or reset. The ledger belongs to each test because test cases write invoices, payment state, and tax jobs.

The invoice factory creates distinct references. Static fixtures such as `IMPORT-101` can be reused by different tests because each test has a separate book. The API isolation test uses the same reference in two sessions and verifies that each session gets its own result. For a real service, use an isolated tenant, worker account, or test-run namespace, along with ownership-aware cleanup that tolerates partially completed setup.

`fullyParallel` lets tests from the same file run simultaneously. Workers are OS processes within a run. A shard is a slice of the suite that can run in a separate job or machine. Increasing workers can expose saturated CPU, browser memory, or backend connection limits. Run the same cases with one and several workers when you investigate failures that appear only under load.

### HTTP and accounting contracts

| Route | Exercise |
| --- | --- |
| `POST /api/session`, `GET /api/session`, `DELETE /api/session` | Login issues a session, a read checks it, and logout revokes it. |
| `POST /api/invoices` | A valid invoice returns 201. A duplicate reference returns 409. Invalid decimal data returns 422. |
| `GET /api/invoices` and `GET /api/invoices/{reference}` | List and read within the authenticated book. |
| `PUT /api/invoices/{reference}/payment` | Record payment on an open invoice. Repeating the same transition returns the paid invoice. |
| `PUT /api/invoices/{reference}/reconciliation` | Reconcile a paid invoice. Attempting it on an open invoice returns 409. |
| `POST /api/imports` | Accept a `text/csv` batch. Validate every row and reference before committing the batch to the book. |
| `GET /api/exports/invoices.csv` | Return a CSV attachment with headers, cents, tax code, and payment status. |
| `POST /api/tax-jobs`, `GET /api/tax-jobs/{id}` | Accept a snapshot with 202 and report `pending`. Poll the same job until it reports `ready` and includes the summary. |

The illustrative report counts all invoices and sums their tax, including open invoices. It reports taxable subtotal separately from grand total. A standard `125.00` USD invoice produces 938 cents of tax. A standard `0.20` USD invoice produces exactly 1.5 cents before rounding, so the tax is 2 cents. The API test case table includes that boundary, a fraction below half a cent, and a zero-rated invoice.

## Practice the interview scenarios

Use the question, speak your answer aloud, then open the mapped implementation and run the smallest relevant spec.

| Common interview question | Answer to practice | Source |
| --- | --- | --- |
| How do you structure your UI framework? | Keep business intent and expectations in specs. Put reusable locators and interactions in chosen page sections. Put lifecycle in fixtures and HTTP routes in a client. | `tests/ui/invoices.spec.ts`, `tests/pages/workspace.page.ts` |
| Why choose `getByRole` and `getByLabel`? | They express the visible or accessible contract. Scope repeated controls to their region, table row, or form. | `tests/pages/ledger-table.ts`, `tests/pages/invoice-form.ts` |
| How do locator actions handle rendering? | Playwright checks actionability such as visibility and the ability to receive events before it clicks. A web-first assertion re-resolves a locator as it checks the expected result. | `tests/ui/invoices.spec.ts` |
| How do you wait for a job that completes asynchronously? | Poll the smallest meaningful API field with a deadline. For a user journey, assert the final rendered state. | `tests/api/tax-report.spec.ts`, `tests/ui/tax-report.spec.ts` |
| What is auto-waiting versus waiting for an event? | Actionability waits for an element to be usable. A domain-specific event wait observes a response, download, tab, or dialog caused by the next action. Register it before the action. | `tests/ui/invoices.spec.ts`, `tests/pages/documents-panel.ts` |
| How do you automate an iframe? | Identify the iframe by title and use `frameLocator` to locate content inside it. Check the parent result after the child applies the rate. | `tests/pages/invoice-form.ts`, `tests/ui/integrations.spec.ts` |
| How do you find controls in Shadow DOM? | Use role and text locators to reach controls inside open shadow roots. For a closed root, test the public behavior of the component or use a contract agreed with its owner. | `tests/pages/tax-panel.ts`, `demo/browser/tax-policy.ts` |
| How do you switch to a new tab? | Listen for `context.waitForEvent('page')` before the click and retain the returned Page. A page-specific `popup` event is another option when the opener is the relevant scope. | `tests/pages/ledger-table.ts`, `tests/ui/navigation.spec.ts` |
| How do tabs and contexts share authentication? | Tabs in one context share its cookies. A fresh context has a separate cookie jar. Passing a storage-state snapshot initializes a new context with that saved state. | `tests/ui/navigation.spec.ts` |
| Where would you store reusable auth state? | Use a setup project when reuse is safe. Keep state files outside version control and create separate state per account when tests modify shared server data. This project exercises the snapshot in memory. | `tests/ui/navigation.spec.ts`, `.gitignore` |
| How do you handle a native dialog? | Register the dialog promise before clicking and accept or dismiss it in the promise handler. An unresolved dialog blocks the click. Check the message and the business outcome. | `tests/pages/ledger-table.ts`, `tests/ui/invoices.spec.ts` |
| How do you automate uploads? | Set files on the real input through `setInputFiles`. For a UI that only exposes a chooser, register its `filechooser` event before clicking and call `setFiles`. | `tests/pages/documents-panel.ts`, `tests/data/files` |
| What should a download test verify? | Wait for the download event, assert the filename and successful completion, and parse its contents. Save it to the test's own output path so workers have independent files. | `tests/support/download.ts`, `tests/ui/documents.spec.ts` |
| How do you exercise keyboard paths and drag-and-drop? | Use locator `press` for the accessible keyboard path and `dragTo` for native drag-and-drop. Check that both paths reach the same persisted state. | `tests/ui/integrations.spec.ts`, `tests/ui/reconciliation.spec.ts` |
| When do you mock the network? | Inject a failure that would be hard to reproduce reliably, then verify error and recovery behavior. Preserve a separate real-service success case. | `tests/ui/tax-report.spec.ts` |
| How do you seed data without a long UI setup? | Call the setup API in the same cookie jar used by the browser. Keep a dedicated UI scenario for the behavior skipped during seeding. | `tests/support/fixtures.ts`, `tests/ui/reconciliation.spec.ts` |
| What belongs in fixtures and hooks? | Put reusable, scoped dependencies with teardown in fixtures. Use hooks for setup or diagnostics shared by a clear group of tests. | `tests/support/fixtures.ts`, `tests/ui/documents.spec.ts`, `tests/ui/tax-report.spec.ts` |
| How would you debug a test that fails only in CI? | Open the failed project's trace and compare DOM snapshots, network responses, timing, data, browser version, and worker count. Reproduce with the same project and retry settings. | `playwright.config.ts`, `.github/workflows/playwright.yml` |
| How do you keep failed retries visible? | Use Playwright's final outcome to recognize flaky cases, keep their first failure artifacts, and fail the regular quality gate when any case becomes flaky. | `playwright.config.ts`, `tests/reporters/run-summary.ts` |
| When do you use a custom reporter? | Emit metadata a team dashboard or CI parser needs. Use the built-in HTML view for debugging and JUnit for established consumers. | `tests/reporters/run-summary.ts` |
| What does good API coverage add here? | It tests precise currency boundaries, status transitions, idempotence, invalid data, batch atomicity, and a job snapshot with direct HTTP assertions. | `tests/api` |
| Why keep expected totals in test data? | A test that calculates expected values with the app's tax function can repeat the same defect. Independent examples give the assertion its own ground truth. | `tests/data/invoices.ts`, `demo/book.ts` |

### Work through a flaky failure

1. Run `npm run test:retry-demo`. The exercise first records an invoice and deliberately fails on attempt zero. It then proves there is an empty ledger in the new worker and passes on retry one. The exercise command reports one flaky result and exits successfully.
2. Open `reports/retry-demo.json`. Compare `retry`, `workerIndex`, and `parallelIndex`. A retry uses a fresh worker process and a new test context. The parallel slot can stay the same.
3. Run `npx playwright show-report playwright-report-retry`. Expand the initial attempt. Open its trace and screenshot to see the invoice present before the intentional failure.
4. Take the same approach to real intermittent failures. Reproduce with `--repeat-each` and `--retries=0`, identify the missing readiness signal or shared state, and rerun in parallel after fixing it.

Prefer waiting for a state change such as a dialog, an API response, or a visible row. A fixed delay makes a fast run slower and can still fail under load. Set timeouts according to an expected service or UI contract. The application polls its report status, and the tests synchronize on the resulting state.

### Use Codegen and AI as review tools

Start `npm run demo` in one terminal. In another, run `npx playwright codegen http://127.0.0.1:4173/login` and record a zero-rated invoice. Compare the generated locators with `InvoiceForm`. Keep the role and label locators and express the business assertions explicitly. Stop the standalone server before running the generated or refactored spec in the framework.

For an AI-assisted drill, share the synthetic invoice API spec, the data factory, and the tax input contract with your preferred coding assistant. Try this prompt.

> Suggest three independent tax-boundary tests for this demo. Show the subtotal, tax code, expected cents, and calculation by hand. Propose the smallest edit to the typed case table. Preserve per-test isolation and use the real local API. Explain how I can verify each expectation.

Review the output against the app contract. Calculate the expected values independently, inspect any new locators or waits, and run `npm run check` and `npm test -- --grep @tax`. The suite runs with deterministic fixtures and requires zero AI credentials. Playwright also exposes optional planner, generator, and healer agents through `npx playwright init-agents --loop=vscode --project=chromium`. Try them on a practice branch and review generated changes before merging. [Playwright Test Agents](https://playwright.dev/docs/test-agents)

### Exercises for a live coding round

1. **Boundary value**. In the tax case table, add a standard `0.07` USD invoice. Predict 1 cent of tax and 8 cents total. Run only the API project with `--grep @tax`.
2. **Observable UI state**. Extend the duplicate reference scenario to verify the form still contains the entered customer before correction. Keep the locator in `InvoiceForm` and the business assertion in the spec.
3. **Race condition**. Explain what could happen if the download event listener were registered after the click. Use the trace and the existing implementation to walk through the event order.
4. **Parallel safety**. Add a fixed reference in two independent tests and run both using four workers. Explain why both can create the same reference and how a shared staging tenant would change your approach.
5. **Service degradation**. Add a case that simulates a response failure for one specific request. Describe what you would still test against the real endpoint and how you would tell the two kinds of evidence apart in CI.

## CI, troubleshooting, and readiness review

GitHub Actions triggers on pushes to `main`, pull requests, and manual runs. The Windows and Ubuntu quality jobs use the Node version from `.nvmrc` and install the locked development dependencies with `npm ci --include=dev`. They check TypeScript and lint and build the demo. After both pass, a four-job matrix runs the API and the three browser projects independently on Ubuntu. The browser jobs install their corresponding Linux libraries. A failing test job leaves the other test projects running. The workflow uploads HTML, JUnit, custom summary, and test output for 14 days. Workflow permissions are read-only for repository contents and the Actions steps use pinned revisions.

| Symptom | Check and next action |
| --- | --- |
| npm reports a Node engine mismatch | Run `node --version` in the same VS Code terminal that runs npm. Select Node 24 and repeat `npm ci --include=dev`. |
| VS Code reports `TS7031` or `TS7006` on test fixtures or `TS2307` on `@playwright/test` | Run **Install and check project** from the repository root. Playwright's dependency supplies the callback types that TypeScript uses for `page` and other fixtures. Select the workspace TypeScript version, then restart the TypeScript server if the editor still shows stale errors. |
| Playwright cannot find a browser executable | Run the browser installation with the same checked-out Playwright version. A browser cache from a different version can be missing the required build. |
| A Linux browser reports missing shared libraries | Run `npx playwright install --with-deps <browser>` on a supported distro. Confirm the listed system packages can be installed on that machine. |
| Playwright says the health URL is occupied | Stop the other demo or use an unused `ACCOUNTING_PORT`. Each run starts a fresh server by design. |
| An invoice seeded by an API is absent in a browser | Ensure the API call used `page.request` from that test's context. Check the list request and response in the trace. |
| A new-tab, upload, or dialog test stalls | Check the event listener order and confirm the click, correct context, or input is the one that emits the event. |
| An assertion passes locally but fails in CI | Read the failed attempt in HTML, inspect the trace, and compare projects and test data. Repeat with the CI browser and worker count. |

### Review before adopting the framework

- **Business coverage**. The suite verifies authentication, invoice totals, rounding, duplicate handling, reconciliation, import atomicity, export contents, and asynchronous report snapshots through real browser or HTTP boundaries.
- **Isolation**. Per-test cookie jars and session-specific books support parallel runs. Generated references and per-test artifact paths reduce collisions. The retry exercise demonstrates that setup can be repeated after a failure.
- **Maintainability**. Strict TypeScript, lint rules, scoped page objects, named business steps, focused fixtures, and typed data provide a reviewable starting point.
- **Operations**. The CI matrix separates browser failures, installs the matching engines and Linux libraries, and retains diagnostics. Web-first assertions, explicit event waits, bounded polling, and the flaky-test gate make instability visible.
- **Adopting it against a company sandbox**. Map the demo's contracts to the actual application, provision dedicated accounts and synthetic data, set access controls and retention for reports, and size browser workers according to service capacity. Keep financial expectations tied to independently verified product rules. The included demo uses one process, test-only authentication, in-memory data, and illustrative U.S. dollar values.

### Verification performed

The local checks ran on Debian 13 Linux with Node 24.22.3 and Playwright 1.65.1. Browser startup in the managed workspace used task-local Linux libraries for WebKit and Firefox launch settings for the workspace's filesystem and namespace restrictions.

| Check | Observed result |
| --- | --- |
| `npm run check` | Strict TypeScript and ESLint passed. |
| `npm test` | 61 passed. The API project ran 13 cases, and each browser ran all 16 UI scenarios. |
| `npm test -- --repeat-each=3 --workers=4 --retries=0` | 183 passed with zero retried, skipped, or flaky cases. |
| `npm run test:retry-demo` | The intentional first failure captured a screenshot and trace. The retry passed in a different worker with a fresh ledger. |
| Reporting review | HTML rendered the screenshot and CSV attachments. JUnit and the custom JSON report agreed on total tests and outcomes. |
| CI and dependency checks | The workflow passed actionlint. The npm audit found zero known vulnerabilities at review time. |

### Source references

- Playwright fixture lifecycle and per-context browser state. [Test fixtures](https://playwright.dev/docs/test-fixtures) · [Browser contexts](https://playwright.dev/docs/browser-contexts)
- Trace diagnosis and evidence collection. [Trace Viewer](https://playwright.dev/docs/trace-viewer) · [Reporters](https://playwright.dev/docs/test-reporters)
- TypeScript object shapes and safe checks. [Object Types](https://www.typescriptlang.org/docs/handbook/2/objects.html) · [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
