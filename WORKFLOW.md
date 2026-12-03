# Workflow and interview guide

Ledger Lab is a local app with synthetic users, illustrative USD tax rates, and one in-memory ledger per session. Start with a single invoice test so you can follow the actions and inspect the evidence before running the full matrix.

## 1. Run and read one test

1. Open the repository root in VS Code. Use Node.js 24 LTS and run **Tasks: Run Task → Install and check project**. The terminal commands are `npm ci --include=dev` and `npm run check`. In Windows PowerShell, use `npm.cmd` when script execution blocks `npm.ps1`.
2. Choose **TypeScript: Select TypeScript Version → Use Workspace Version** from a TypeScript editor. If diagnostics persist after installation, run **TypeScript: Restart TS Server**. The fixture types come from the installed Playwright package.
3. Run `npx playwright install chromium` and `npm test -- tests/ui/invoices.spec.ts --project=chromium --grep @smoke`. The runner builds the demo, waits for `GET /health`, and shuts the server down when the run ends.
4. Open `npm run report` and expand the taxable-invoice test. Read the named steps in order. In VS Code, choose **Debug Test** with a breakpoint inside `InvoiceForm.fillInvoiceFields` to inspect each locator action.

Try the same flow manually with `npm run demo`. Open `http://127.0.0.1:4173` and sign in as `analyst@example.test` using `ledger-lab-demo`. Create a standard-rate invoice for `125.00` USD, preview it, record a payment, and reconcile it. Stop the manual server before running tests on the same port. For another port, use `ACCOUNTING_PORT=4174 npm test` in Bash, or set `$env:ACCOUNTING_PORT = '4174'` then run the command in PowerShell.

## 2. Follow the execution and the files

| Layer | What to read and why |
| --- | --- |
| Runner | The API project reads `tests/api`. Chromium, Firefox, and WebKit run the same specs from `tests/ui`. The config owns timeouts and server startup. [playwright.config.ts](playwright.config.ts) |
| Fixtures | A spec that requests `api` gets a signed-in standalone request context. A spec that requests `signedIn` gets an API client and a workspace page with the same cookies. Sign-in creates a ledger and sign-out releases it. [fixtures.ts](tests/fixtures.ts) |
| HTTP client | Methods such as `createInvoice` return the Playwright `APIResponse` so the test can check status, headers, and body. `createTestInvoice` checks for 201 immediately because setup must succeed before another action starts. [accounting-api.ts](tests/api/accounting-api.ts) |
| Page objects | `WorkspacePage` groups the visible workspace sections. The component objects name and scope locators. They hold coordinated actions such as filling three fields or handling a native dialog. [workspace.page.ts](tests/pages/workspace.page.ts) · [workspace components](tests/pages/workspace) |
| Test data | `newInvoiceData()` returns a new reference and default values. Override the fields relevant to the case. Tax examples use expected cents worked out independently of the demo. [invoices.ts](tests/data/invoices.ts) · [CSV samples](tests/data/files) |
| Demo | `server.ts` serves pages and assets. `api.ts` handles HTTP routes and sessions. `ledger.ts` applies the accounting rules. The workspace script connects the forms, ledger, and tax panel. [server.ts](demo/server.ts) · [api.ts](demo/api.ts) · [ledger.ts](demo/ledger.ts) · [workspace.ts](demo/browser/workspace.ts) |
| Reports | HTML shows the steps and attachments. JUnit carries structured test results. The custom JSON reporter records final outcomes and each attempt after retries are finished. [run-summary.ts](tests/reporters/run-summary.ts) |

In `fixtures.ts`, `await use(api)` hands the signed-in client to the test. The `finally` block runs after the test passes or fails. Playwright creates only the fixtures the test requests. The login UI spec uses Playwright's built-in guest `page` so it can exercise sign-in through the form. The CSV import group uses `beforeEach` for a row that both cases need, with a separate ledger for each test.

Keeping business assertions in the spec shows what outcome the test promises. A reusable locator belongs in its page object. For a single action such as `click()`, `check()`, or `press('Enter')`, use the named locator directly in the step. This exposes the Playwright API you need to explain in an interview.

### Walk the complete browser journey

Open the payment spec and follow the first test. Create an invoice through the form and check its status is **Open**. Dismiss the native payment confirmation and verify the status stays **Open**, then accept it and locate the **Paid** invoice in the unmatched list. Drag the card into **Matched payments**. Reload, enable the settled filter again, and verify the saved **Reconciled** status. [UI payment journey](tests/ui/payments.spec.ts)

The `row` variable holds a locator, which finds the matching row each time it is used. It still works after the table has refreshed or the page has reloaded. `InvoiceTable.answerPaymentDialog` captures the prompt, resolves the dialog, and waits for the click to finish. Its explicit `'accept' | 'dismiss'` parameter makes the two outcomes visible at the call sites. [InvoiceTable](tests/pages/workspace/invoice-table.ts)

### Walk the same rules through HTTP

Open the API payment spec. Start an invoice with `createTestInvoice`, try to reconcile it early and verify **409**, then record payment with **200**. Repeat the `PUT` to check idempotence. Reconcile it and read the same reference with `GET` to verify that **Reconciled** is the persisted status. [API payment journey](tests/api/payments.spec.ts)

For a new tax calculation case, submit through `createInvoice` and assert the returned cents. A standard `0.20` USD invoice produces exactly 1.5 cents of tax before rounding, so the response should contain 2 cents of tax and 22 cents total. Each table entry creates its own test. [Tax case table](tests/data/invoices.ts)

## 3. Find a UI or API test

Search the Playwright Testing view for a term in a test title, such as **Dropdown**, **Confirm dialog**, **Shadow DOM**, or **POST CSV**. The learning guide gives the exact title, file, implementation, and expected result for each case. The cheat sheet gives syntax and a short example for the built-in methods. [UI test index](PLAYWRIGHT-LEARNING-GUIDE.md#step-5-practice-the-ui-flows) · [API test index](PLAYWRIGHT-LEARNING-GUIDE.md#step-6-practice-the-same-business-rules-through-http) · [Cheat sheet](PLAYWRIGHT-CHEAT-SHEET.md)

```bash
npm test -- --project=chromium --grep "Dropdown and web table"
npm test -- --project=api --grep "POST CSV"
```

## 4. TypeScript patterns you will see

| Syntax | How to read it |
| --- | --- |
| `import type { Page }` | The compiler uses the import to check types and erases it from the generated JavaScript. |
| `interface InvoiceInput` | An invoice draft has a reference, customer, decimal subtotal string, and tax code. The server turns the subtotal into cents after validation. |
| `const { invoiceForm, invoiceTable } = workspace` | Destructuring assigns two properties to local variables with the same names. |
| `constructor(private readonly page: Page)` | TypeScript stores the argument in a class field. Methods in the class can read it and the reference stays fixed. |
| `readonly saveButton: Locator` | This is a typed handle for the Save button. The constructor sets it once. Playwright resolves the handle when you click or assert. |
| `Partial<InvoiceInput>` | The draft factory accepts any subset of invoice fields. The final `...overrides` copies the supplied fields over the defaults. |
| `Pick<InvoiceInput, 'reference' \| 'customer' \| 'subtotal'>` | `fillInvoiceFields` needs those three fields. The spec chooses a tax code with the dropdown or the iframe. |
| `'accept' \| 'dismiss'` | The union limits the dialog decision to two supported values. Each call specifies which path to take. |
| `Promise<APIResponse>` and `await` | The request returns a promise of an HTTP response. Await it before checking the status or reading JSON. |
| `const [download] = await Promise.all([...])` | The first promise listens for the download, the second clicks the link, and both complete before you use the file. Destructuring retains the download result. |
| `TaxJob` and `job.status === 'ready'` | The pending and ready types share an ID. Only the ready type has `report`, so checking the status lets TypeScript understand when it is available. |
| `unknown` and `as TaxJob` | Validate external values before using them. A type assertion describes the expected response to the compiler. Status and shape assertions check the real response. |

Read `tests/fixtures.ts` after you are comfortable with one spec. `base.extend<Fixtures>` adds typed fixtures to Playwright's built-in test. For the fixture lifecycle, read `openTestSession`, `await use(...)`, and `closeTestSession` in that order. The test runs while `use` is waiting. Cleanup is in `finally`.

## 5. Interview questions to practice

- **How do you pick a locator?** Start with the role or form label that describes the control. Scope repeated controls to a region or an invoice row, and match that row's reference exactly. Use a stable element ID when the report value has no distinct accessible name. [Invoice form](tests/pages/workspace/invoice-form.ts) · [Invoice table](tests/pages/workspace/invoice-table.ts)
- **Where do your assertions go?** Put business expectations in the spec so someone can read the observable outcome. Page objects own the locators and coordinated browser actions. The shared client owns HTTP methods and encoding. [Invoice UI spec](tests/ui/invoices.spec.ts) · [API client](tests/api/accounting-api.ts)
- **How do you synchronize an action?** Use actionability checks for controls. Use a locator assertion for UI state, `expect.poll` for a changing API state, and an event listener for a response, dialog, download, or tab. Register the event listener before the triggering action. Resolve native dialogs while the click is still pending. [Invoice UI spec](tests/ui/invoices.spec.ts) · [Invoice table](tests/pages/workspace/invoice-table.ts) · [Tax job API spec](tests/api/tax-report.spec.ts)
- **What does an iframe change?** Its controls belong to a separate document, so use `frameLocator`. The tax guide sends its selection to the parent form. Assert the resulting parent value and the saved invoice. [Tax widgets](tests/ui/tax-widgets.spec.ts)
- **How do you handle Shadow DOM?** Role and text locators reach controls inside open shadow roots. For a closed root, test the component's public behavior or agree on an accessible test surface with its owner. [Tax panel](tests/pages/workspace/tax-panel.ts)
- **How do you handle new tabs and authentication?** A new page shares its context's cookies. Listen on that context when the next page matters. A fresh context has a new cookie jar, which you can initialize with storage state. Keep cookie snapshots out of Git. [Browser contexts](tests/ui/browser-contexts.spec.ts)
- **How do you verify a file?** Set the file on the input, then submit. For export, register the download event first, check the filename, save into the test's output path, and parse the file. If a control exposes a file chooser, listen for `filechooser` and use `setFiles`. [UI documents](tests/ui/documents.spec.ts) · [CSV API](tests/api/documents.spec.ts)
- **Why create test data through the API?** It makes UI setup quick and repeatable. `page.request` shares cookies with the page, so the test data created via the API appears in its ledger. A standalone request context gives API-only tests their own cookie jar. [Fixtures](tests/fixtures.ts) · [API sessions](tests/api/session.spec.ts)
- **Where do fixtures and hooks fit?** A fixture owns a resource and its cleanup. Use `beforeEach` for group setup and `afterEach` for group diagnostics that add context beyond the standard trace. A test-scoped fixture runs for each case and retry, giving every writer its own ledger. [Fixtures](tests/fixtures.ts) · [Import hook](tests/ui/documents.spec.ts)
- **When should you stub the network?** Make an error reproducible at a defined boundary. The tax report test returns one 503, checks the user feedback, and lets the next request use the real endpoint. The separate success case uses the real endpoint throughout. [Tax report UI spec](tests/ui/tax-report.spec.ts)
- **Why test via both the UI and API?** UI tests verify what an analyst can do and see. API tests give precise evidence for validation, cents, headers, repeated requests, and atomic writes. The payment journey shows the same state changes at both boundaries. [UI payments](tests/ui/payments.spec.ts) · [API payments](tests/api/payments.spec.ts)

## 6. Diagnose a failure and run a retry

1. Open the failed project in the HTML report. Start at the first failed step. Check the locator, DOM snapshots, and network request in the trace.
2. Rerun the same test on that browser. Use `--debug` to step through it and `--repeat-each=3 --retries=0` to test whether the failure repeats. Compare one worker with several workers if it appears under load.
3. Run `npm run test:retry-demo`. Attempt zero creates an invoice and deliberately fails. Attempt one checks that its new ledger is empty, then creates the same reference and passes.
4. Compare the two attempts in `reports/retry-demo.json`. The `workerIndex` changes when Playwright replaces a failed worker. The `parallelIndex` identifies the worker slot and can stay the same. Open `npx playwright show-report playwright-report-retry` to see the failure screenshot and trace.

The regular suite uses web-first waits and fails its quality gate for any test that passes only on retry. CI checks the build on Windows and Linux, then runs the four test projects independently on Ubuntu. Find HTML, JUnit, and the per-attempt JSON summary in the run artifacts. To split a large project across machines, assign each job a shard such as `--shard=1/2` or `--shard=2/2`. For concurrent local runs, use separate checkouts and ports so each run owns its reports.

| Symptom | Next check |
| --- | --- |
| Missing fixture types in VS Code | Install the development dependencies with the setup task and select the workspace TypeScript version. Restart the TS server if the errors remain. |
| Browser executable or libraries are missing | Install the matching engine with `npx playwright install <browser>`. On supported Linux releases use `--with-deps` when system libraries are missing. |
| Health URL is occupied | Stop the manual server or set a different `ACCOUNTING_PORT`. The demo and Playwright read the same setting. |
| An invoice created via the API is absent in the UI | Check whether setup used the `signedIn.api` fixture and look at the browser's ledger GET in the trace. |
| An event wait timed out | Check that the bound page or context is the one that triggers the event and that the listener starts before the click. |

## 7. Try a live-coding change

1. **Add a rounding example.** Add a standard `0.07` USD example to the case table. Predict 1 cent of tax and 8 cents total. Run it with `npm test -- --project=api --grep @tax`.
2. **Practice a negative assertion.** Extend the duplicate-invoice case to check the customer field retains its value after rejection. Place the locator in the form object and the assertion in the scenario.
3. **Explain an event race.** Use the download trace to explain why a listener started after the click can miss the event. Then explain why a confirm dialog must be resolved before a click can finish.
4. **Review generated code.** Start `npm run demo` and record a zero-rated invoice with `npx playwright codegen http://127.0.0.1:4173/login`. Ask a coding assistant to propose one independent tax boundary and explain the expected cents. Check the calculation, selectors, and waits yourself, then run `npm run check` and the affected test. Playwright also provides optional planner, generator, and healer agents for a practice branch. [Playwright Test Agents](https://playwright.dev/docs/test-agents)

For an application sandbox, keep the test layers and replace the demo's account setup and API contracts with the sandbox's real equivalents. Provision isolated test accounts and synthetic records, and review access and retention for report artifacts. The included demo uses illustrative tax rules and process-local data.

## References

- Fixture lifetime and browser isolation. [Playwright test fixtures](https://playwright.dev/docs/test-fixtures) · [Browser contexts](https://playwright.dev/docs/browser-contexts)
- Finding controls and waiting for results. [Locators](https://playwright.dev/docs/locators) · [Assertions](https://playwright.dev/docs/test-assertions)
- Test evidence. [Trace Viewer](https://playwright.dev/docs/trace-viewer) · [Reporters](https://playwright.dev/docs/test-reporters)
- TypeScript types and runtime checks. [Object types](https://www.typescriptlang.org/docs/handbook/2/objects.html) · [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
