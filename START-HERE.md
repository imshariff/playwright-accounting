# Start here · Playwright with TypeScript

Use **one lesson per sitting**. Keep this guide open on the left in VS Code. On the right, press **Ctrl+P**, type the first file name and follow the links in order. Try the exercise before reading the answer. Tick the checkpoint only when you can do it again without hints. Undo practice edits before the next lesson.

| Module | Lessons | What you will demonstrate |
| --- | --- | --- |
| 1 · Write and debug a UI test | [01](#01-run-one-invoice-test) · [02](#02-read-invoice-data) · [03](#03-wait-for-the-right-result) · [04](#04-write-a-browser-check) · [05](#05-trace-a-test-in-both-directions) | Follow a call down to the browser and back |
| 2 · Understand and extend the framework | [06](#06-call-a-page-object-directly) · [07](#07-follow-a-fixture) · [08](#08-add-a-tax-case) · [09](#09-test-the-api) · [10](#10-use-the-api-to-prepare-a-ui-test) | Build a test, set up data and explain cleanup |
| 3 · Run the suite and explain it in an interview | [11](#11-run-tests-in-parallel) · [12](#12-read-a-failure-trace) · [13](#13-map-github-actions-to-azure-devops) · [14](#14-run-in-docker) · [15](#15-rehearse-the-interview) | Troubleshoot CI and defend your design |

**Coming from Serenity?** A spec contains tests like a JUnit class. Playwright's `test.step` names a block in the report. Its callback runs the code you see inside it. There is no hidden step library. A page object holds locators and actions. Fixtures prepare and release resources. The API client fills a role similar to your REST Assured helper.

## Module 1 · Write and debug a UI test

### 01 Run one invoice test

**Goal** — Follow one invoice from entry to the saved total.

**Open** — [README.md](README.md) → [package.json](package.json) → [tests/ui/invoices.spec.ts](tests/ui/invoices.spec.ts#L9-L56).

Complete the README setup once. The **subtotal** is the price before tax. For $125.00, the demo applies 7.5% and rounds $9.375 to $9.38. The **total** is $134.38. The **ledger** is the record of invoices and their payment status.

**Try in VS Code** — Run `npm run test:invoice`, then `npm run report`. Expand **Create an invoice and verify tax and total**. Find the four named steps and open the attached screenshot. Compare the seven cells with the expected list. Stop the report with Ctrl+C.

**Interview** — What starts the application?

**Say** — “The Playwright config starts the demo and waits for its health check. The test then works with a fresh session.”

- [ ] **Checkpoint** — I can run just one test and find the tax and total in its report.

### 02 Read invoice data

**Goal** — Read a TypeScript object and change one field safely.

**Open** — [demo/contracts.ts](demo/contracts.ts#L1-L14) → [tests/data/invoice-data.ts](tests/data/invoice-data.ts#L1-L15) → [tests/ui/invoices.spec.ts](tests/ui/invoices.spec.ts#L11-L22).

```ts
const invoiceData = buildInvoiceData({ subtotal: '125.00' });
```

- **Our code** — `buildInvoiceData` is a standalone function. It builds an object in memory. No browser or HTTP request runs here. `export` makes it available to another file and `import` brings it in.
- **JavaScript** — `const` keeps the same binding. Use `let` when you intend to assign a new value. The form takes a string like `'125.00'`. The saved response uses numeric cents.
- **TypeScript** — `InvoiceInput` describes four fields. `Partial<InvoiceInput>` lets you supply any subset. `TaxCode` allows `'STANDARD'` or `'ZERO'`. Types help while editing. They do not validate a response at runtime.
- **Node.js** — `randomUUID()` supplies a fresh reference. **Spread** in `...overrides` copies your fields last, so your values win. **Rest** in [the CSV import](demo/ledger.ts#L94) works the other way. `const [header, ...records] = rows` keeps the first row and collects the others in an array. With [invoices.csv](tests/data/files/invoices.csv), those are IMPORT-101 and IMPORT-102.

**Try in VS Code** — Add `customer: 'River Books'` beside the subtotal in the first test. Run `npm run test:invoice`. Find the changed name in the screenshot. Undo.

**Interview** — Why use a data factory?

**Say** — “It gives each test fresh, valid data. I only change the fields that matter to the case.”

- [ ] **Checkpoint** — I can explain which value wins when the same key appears twice.

### 03 Wait for the right result

**Goal** — Predict what a method returns and when the next line runs.

**Open** — [tests/pages/login.page.ts](tests/pages/login.page.ts) → [tests/api/accounting-api.ts](tests/api/accounting-api.ts#L20-L22) → [tests/ui/invoices.spec.ts](tests/ui/invoices.spec.ts#L18-L34).

| Actual call | What you get | Why |
| --- | --- | --- |
| `buildInvoiceData()` | Invoice input immediately | Ordinary function |
| `workspace.open()` | `Promise<void>` | After `await` the navigation has completed, with no useful return value |
| `api.createInvoice(invoiceData)` | `Promise<APIResponse>` | After `await` you can inspect the reply |
| `response.status()` | Number immediately | The response is already available |

**JavaScript** supplies `Promise`, `async` and `await`. TypeScript adds the result type inside `<…>`. An `async` function always returns a promise. The API method can return `this.request.post(...)` directly because Playwright already supplies one.

In `async () => { ... }`, the arrow defines a function for Playwright to call. Here `async function () { ... }` would also work because the callback does not use its own `this`. On the invoice POST, `(reply) => ...` receives each response and returns true only for the matching path and HTTP method.

**Try in VS Code** — Set a breakpoint with F9 on `expect(response.status())`. Run **Debug Test**. Inspect `response.status()` in the Debug Console. Read the preceding lines in order. Register the listener, start the click, wait for both with `Promise.all`. `[response]` takes the first input's result, even if the click finishes first.

**Interview** — Why start listening before Save?

**Say** — “The application can reply before the click finishes. I register the listener first so I catch even a fast POST.”

- [ ] **Checkpoint** — I know why `await` is used for the click and omitted for `status()`.

### 04 Write a browser check

**Goal** — Choose a locator and check what the user sees.

**Open** — [demo/public/workspace.html](demo/public/workspace.html#L24-L69) → [invoice-form.ts](tests/pages/components/invoice-form.ts#L20-L34) → [invoice-table.ts](tests/pages/components/invoice-table.ts#L21-L26) → [invoices.spec.ts](tests/ui/invoices.spec.ts#L18-L48).

```ts
await invoiceForm.taxCode.selectOption(invoiceData.taxCode);
await expect(invoiceForm.taxCode).toHaveValue('STANDARD');
```

`taxCode` is our locator property. Playwright's `getByLabel('Tax code')` describes the field, `selectOption` changes it and `toHaveValue` checks it. A locator finds the current element when used. Scope repeated controls to their region. Keep reusable locators beside their page or component. Use one shared constant for a genuine shared value like `demoCredentials`. Keep expected tax independent of the application's calculation.

**Try in VS Code** — Add the second line just after selecting the tax code, before Save resets the form. Run `npm run test:invoice`. Change the expected value to `'ZERO'` once, read the failure and undo both edits.

**Interview** — Is HTTP 201 enough?

**Say** — “It confirms the server accepted the invoice. I also check the user sees the correct reference, tax, total and status.”

- [ ] **Checkpoint** — I can write a locator assertion without a fixed delay.

### 05 Trace a test in both directions

**Goal** — Start at one test, reach the exact action and assertion, then find every caller.

**Open** — [invoice spec](tests/ui/invoices.spec.ts#L9-L56) → [fixture](tests/fixtures.ts#L35-L46) → [workspace](tests/pages/workspace.page.ts) → [form](tests/pages/components/invoice-form.ts) → [table](tests/pages/components/invoice-table.ts) → [invoice spec](tests/ui/invoices.spec.ts#L35-L48).

**Try in VS Code** — Select the exact symbol below. Use **F12** for definition, **Alt+F12** to peek and **Alt+Left** to return. F12 follows code definitions. To watch execution, set breakpoints on the fixture's `new WorkspacePage`, the first `fill` and the spec's `toHaveText`. Choose **Debug Test** and press F5 between stops. F10 steps over, F11 steps in and Shift+F11 steps out.

| Select in order | Where to go next | What runs |
| --- | --- | --- |
| `test` in the spec | [fixtures.ts · base.extend](tests/fixtures.ts#L23) | Our exported test extends Playwright's built-in test. `expect` is re-exported unchanged. |
| `signedInSession` in the callback | [fixture body](tests/fixtures.ts#L35-L46) | If F12 shows the type on line 8, search for `signedInSession: async`. Playwright prepares this before the test body. |
| `signInForTest` | [fixture helper](tests/fixtures.ts#L11-L16) → [AccountingApi.signIn](tests/api/accounting-api.ts#L8-L10) | Our helper calls Playwright `request.post` using `page.request`. Our setup check expects 201. |
| `WorkspacePage` after `new` | [constructor](tests/pages/workspace.page.ts#L19-L30) → [InvoiceForm](tests/pages/components/invoice-form.ts#L20-L35) and [InvoiceTable](tests/pages/components/invoice-table.ts#L12-L19) | Creates the page object and its sections on the same tab. F12 on a property can show its declaration. Search for `this.invoiceForm =` to find the assignment. |
| `use` | [handover](tests/fixtures.ts#L41) → [test body](tests/ui/invoices.spec.ts#L11-L16) | Playwright gives the callback `{ api, workspace }` as `signedInSession`. If F12 opens library types, return to the callback. Only now does the test call `buildInvoiceData`. |
| `open` | [WorkspacePage.open](tests/pages/workspace.page.ts#L32-L35) | Our method calls Playwright `page.goto('/workspace')`. |
| `fillInvoiceFields` | [InvoiceForm.fillInvoiceFields](tests/pages/components/invoice-form.ts#L38-L42) | Our method immediately awaits three Playwright `fill` actions in order. Select `reference` and find `this.reference = form.getByLabel(...)` at line 24. |
| `taxCode` then `saveButton` | [form properties](tests/pages/components/invoice-form.ts#L27-L28) → [spec](tests/ui/invoices.spec.ts#L21-L33) | Playwright selects the option, listens for POST and clicks. `expect(...).toBe(201)` is the immediate check. |
| `getInvoiceRow` | [InvoiceTable.getInvoiceRow](tests/pages/components/invoice-table.ts#L21-L26) → [spec](tests/ui/invoices.spec.ts#L35-L48) | Our method returns a locator. Playwright `getByRole('cell')` and `toHaveText` check all seven cells, in order. The form message has its own assertion. |
| `attach` then `signOutAfterTest` | [attachment](tests/ui/invoices.spec.ts#L50-L55) → [cleanup](tests/fixtures.ts#L42-L45) → [signOut](tests/api/accounting-api.ts#L16-L18) | Playwright attaches the screenshot. The fixture resumes after `use`, sends DELETE and checks 204 even after an ordinary test failure. |

**Go back from an action** — In `invoice-form.ts` select the enclosing **fillInvoiceFields** method name, right-click **Find All References** or press **Shift+F12** for Go to References. Pick `tests/ui/invoices.spec.ts` line 20 for the first test or 71 for its duplicate case. Other calls are in [payments](tests/ui/payments.spec.ts#L17), [tax rates](tests/ui/tax-rate-and-policy.spec.ts#L18), [retry](exercises/retry.spec.ts#L19) and [direct practice](exercises/direct-invoice.spec.ts#L22). From the assertion side, repeat on **getInvoiceRow** and pick line 38. Starting on Playwright's `fill` or `toHaveText` gives unrelated callers too.

**If you land elsewhere** — A `.d.ts` file describes a signature. Go back and select the project method to its left. For an export, follow the import at the top. For an interface try Ctrl+F12 or search Ctrl+Shift+F for the class or assignment. `.spec.ts` holds tests, other `.ts` files hold code or types. [build-demo.mjs](scripts/build-demo.mjs) uses third-party `esbuild` to turn application TypeScript into browser `.js` and a server `.cjs` bundle. Open the original TypeScript to follow the application logic.

**Optional application trail** — The browser submits the form. [saveInvoice](demo/browser/workspace.ts#L15-L40) calls [the POST route](demo/api.ts#L69-L72). [addInvoice](demo/ledger.ts#L62-L69) calls [buildInvoice](demo/ledger.ts#L10-L46). [refreshLedger](demo/browser/ledger.ts#L129-L138) reloads the list and [invoiceRow](demo/browser/ledger.ts#L41-L63) renders the cells. This crosses an HTTP boundary, so F12 cannot jump directly from `click` to the server.

**Interview** — Where is the actual validation?

**Say** — “The table method finds the invoice. The spec checks the cells with a retrying Playwright assertion. Our setup helpers also check that login and data creation succeeded.”

- [ ] **Checkpoint** — I can start at `this.reference.fill` and return to both invoice scenarios without searching for the test title.

## Module 2 · Understand and extend the framework

### 06 Call a page object directly

**Goal** — Create an object yourself before asking a fixture to supply it.

**Open** — [direct-invoice.spec.ts](exercises/direct-invoice.spec.ts) → [login.page.ts](tests/pages/login.page.ts) → [workspace.page.ts](tests/pages/workspace.page.ts) → [authentication.spec.ts](tests/ui/authentication.spec.ts).

```ts
const workspace = new WorkspacePage(page);
const form = workspace.invoiceForm;
await form.fillInvoiceFields(invoice);
```

`page` is Playwright's tab. `WorkspacePage` is our class. `new` creates one instance and runs its `constructor` immediately. In `this.page = page` the left side belongs to this instance and the right side is the supplied tab. Like a Java constructor, this prepares the object. TypeScript uses the word `constructor` instead of the class name.

In [InvoiceTable](tests/pages/components/invoice-table.ts) the shorter `constructor(private readonly page: Page)` declares and assigns the property for you. `readonly` prevents reassignment through TypeScript. The browser can still change. A method in a class like `open()` needs no `function` keyword. The standalone `buildInvoiceData` does.

**Try in VS Code** — Run `npm run test:practice -- direct-invoice.spec.ts`. Step from `new WorkspacePage(page)` to `new InvoiceForm(page)`. Compare the login and `finally` block with the [main invoice scenario](tests/ui/invoices.spec.ts). Both check the same row. The main test also checks the POST, confirmation and screenshot.

**Interview** — When is a separate workflow useful?

**Say** — “I group a repeated business flow when it coordinates several actions. I keep a simple button click visible. A wrapper that just forwards click adds another file to trace.”

- [ ] **Checkpoint** — I can create a page object, call a method and explain which tab it uses.

### 07 Follow a fixture

**Goal** — Explain what runs before, during and after your test.

**Open** — [tests/fixtures.ts](tests/fixtures.ts) → [accounting-api.ts](tests/api/accounting-api.ts) → [demo/api.ts](demo/api.ts#L34-L55) → [UI invoice test](tests/ui/invoices.spec.ts).

| Stage | What happens |
| --- | --- |
| Before | `test as base` renames the Playwright import locally. `base.extend<Fixtures>` registers our fixtures. For `signedInSession`, `signInForTest(page.request)` signs in and checks 201. Each login creates a separate server ledger. |
| During | `await use({ api, workspace })` hands that object to the test. `const { api, workspace } = signedInSession` is shorthand for reading both properties separately. |
| After | The fixture resumes in `finally`. `signOutAfterTest` deletes the session and checks 204. |

The standalone `api` fixture uses Playwright's isolated `request`. For UI setup, use `signedInSession.api` because `page.request` shares browser cookies. Mixing the two can leave your UI empty. [Authentication](tests/ui/authentication.spec.ts) deliberately starts with a guest. The [CSV import group](tests/ui/invoice-csv.spec.ts#L11-L18) uses `beforeEach` for its own starting row.

**Try in VS Code** — Break on lines 37, 41 and 44 of the fixture, plus line 13 of the invoice spec. Debug the invoice. Predict the stop order, then verify it.

**Interview** — Why use fixtures?

**Say** — “I share setup and cleanup while giving each test a separate session. The test asks for the resource it needs.”

- [ ] **Checkpoint** — I can explain why a second login with the same credentials creates a different invoice list.

### 08 Add a tax case

**Goal** — Turn a calculation rule into an independent test.

**Open** — [invoice-data.ts](tests/data/invoice-data.ts#L22-L50) → [API invoice loop](tests/api/invoices.spec.ts#L9-L31) → [demo calculation](demo/ledger.ts#L29-L45).

`for (const taxCase of taxCases)` visits each object. During discovery, each pass registers a test. Later the runner executes each callback with a fresh fixture. The three assignments to `name`, `input` and `expected` could also be written as `const { name, input, expected } = taxCase`.

**Walk one iteration** — The first object has name `'a standard invoice'`, subtotal `'125.00'` and tax code `'STANDARD'`. At run time `buildInvoiceData(input)` supplies the other fields. The POST returns cents. `...expected` spreads `subtotalCents: 12500`, `taxCents: 938` and `totalCents: 13438` into the expected object. `12_500` means 12500. The underscore only improves readability.

**Try in VS Code** — Add this object inside `taxCases`. Run `npm test -- tests/api/invoices.spec.ts --project=api --grep @tax`. Expect five cases, then undo the extra object to restore four.

```ts
{
  name: 'a seven-cent invoice',
  input: { subtotal: '0.07', taxCode: 'STANDARD' },
  expected: { subtotalCents: 7, taxCents: 1, totalCents: 8 },
},
```

**Interview** — Why keep expected cents in the test?

**Say** — “Seven cents times 7.5% gives 0.525 cents, rounded to one cent. If I called the application calculation to predict the answer, the same defect could appear on both sides.”

- [ ] **Checkpoint** — I can explain why the loop creates separate report entries.

### 09 Test the API

**Goal** — Create data, read it back and prove that an invalid request changed nothing.

**Open** — [API client](tests/api/accounting-api.ts) → [sessions](tests/api/session.spec.ts) → [invoices](tests/api/invoices.spec.ts) → [payments](tests/api/payments.spec.ts) → [tax reports](tests/api/tax-report.spec.ts).

| Our method | Playwright underneath | What to check |
| --- | --- | --- |
| `createInvoice` | `request.post` | 201 and body, 409 for a duplicate or 422 for bad input |
| `seedInvoice` | `createInvoice` then `expect(...).toBe(201)` and `json()` | Use only for prerequisite data that must succeed |
| `getInvoice` | `request.get` | Saved fields or 404 after rejection |
| `recordPayment` and `matchPayment` | `request.put` | Repeating payment keeps Paid. Matching moves it to Reconciled |
| `signOut` | `request.delete` | 204 and then 401 on a protected read |

A thin client centralises routes and encoding. It costs one extra hop, so each test still inspects the raw response. A TypeScript cast such as `as Invoice` does not check fields. Use assertions. For the [tax job](tests/api/tax-report.spec.ts), POST once, expect 202, then use Playwright `expect.poll` on GET until ready. A second POST would start another job.

**Try in VS Code** — Run `npm run test:api`. In the duplicate case, inspect `originalInvoice.reference`, the 409 error and the final GET. Explain what checking only the error would miss.

**Interview** — What is idempotency?

**Say** — “Repeating the same operation has the same final effect. Here I send the payment PUT twice and check the invoice stays Paid.”

- [ ] **Checkpoint** — I can choose between a setup helper and a raw response for a negative test.

### 10 Use the API to prepare a UI test

**Goal** — Test one browser behaviour without repeating unrelated UI setup.

**Open** — [fixture](tests/fixtures.ts#L35-L46) → [duplicate invoice](tests/ui/invoices.spec.ts#L58-L83) → [tax report recovery](tests/ui/tax-report.spec.ts#L31-L56) → [invoice CSV](tests/ui/invoice-csv.spec.ts).

```ts
await api.seedInvoice(originalInvoice);
await workspace.open();
```

The first line saves the prerequisite through the shared session. The second loads the browser table. Now the form can test duplicate rejection. With the same pattern, the tax test uses `page.route` with `times: 1` to return a single 503. The next click reaches the real server. This is application recovery, separate from a runner retry.

**Try in VS Code** — In the duplicate scenario add `await expect(invoiceForm.reference).toHaveValue(originalInvoice.reference);` immediately after the error check. Run `npm test -- tests/ui/invoices.spec.ts --project=chromium --grep "Reject a duplicate"`. Explain why the user can correct just one field. Undo.

**Interview** — Why keep some API calls inside UI tests?

**Say** — “I use them to prepare the starting state quickly. The behaviour I am testing still happens in the browser. Another test covers creation through the UI.”

- [ ] **Checkpoint** — I can show where the shared session comes from and where the UI proves the result.

## Module 3 · Run the suite and explain it in an interview

### 11 Run tests in parallel

**Goal** — Separate the number of tests from the number of processes running them.

**Open** — [playwright.config.ts](playwright.config.ts) → [fixtures.ts](tests/fixtures.ts) → [session.spec.ts](tests/api/session.spec.ts#L42-L72) → [browser-contexts.spec.ts](tests/ui/browser-contexts.spec.ts).

A **project** selects a configuration. We have API plus three browsers. A **worker** is a process running tests within one command. A **shard** is a slice of tests for a separate command or agent. `fullyParallel: true` allows tests within a file to run at the same time. The config allows four workers locally and two per CI job. Measure before increasing either number.

**Try in VS Code** — Run these one after the other. Note the time and number of failures. Fourteen API cases plus 16 UI cases on each of three browsers gives 62 executions. The separate exercises have their own configs.

```sh
npm test -- --list
npm run test:chromium -- --workers=1
npm run test:chromium -- --workers=2
```

For sharding practice run `npm test -- --project=chromium --shard=1/2` and then `npm test -- --project=chromium --shard=2/2`. Each selects eight cases. Save each report before the next command overwrites it. Concurrent jobs need separate workspaces or output folders and separate available ports.

**Interview** — What protects parallel runs?

**Say** — “Each UI test gets a browser context and a fresh login. The demo gives that login a separate ledger. Two tabs in one context share cookies. A new context starts clean unless I deliberately restore its state.”

- [ ] **Checkpoint** — I can distinguish a pipeline agent, a project, a worker and a shard.

### 12 Read a failure trace

**Goal** — Diagnose an intermittent failure from the first attempt.

**Open** — [main config](playwright.config.ts) → [run-summary.ts](tests/reporters/run-summary.ts) → [retry config](playwright.retry.config.ts) → [retry.spec.ts](exercises/retry.spec.ts).

**Try in VS Code** — Run `npm run test:retry-demo` and then `npx playwright show-report playwright-report-retry`. Open the failed attempt and click its trace. Look at the last successful browser action and the failed assertion. In `reports/retry-demo.json` compare `retry`, `workerIndex` and `status` for both attempts.

Attempt zero saves RETRY-001 and deliberately fails. Attempt one starts empty and saves the same reference. Only this exercise allows a flaky result. The regular config has zero retries locally, one in CI and `failOnFlakyTests: true`. A pass only on retry fails that quality check.

| Evidence | What it tells you |
| --- | --- |
| `playwright-report/index.html` | Named steps and attachments, opened with `npm run report` |
| `reports/junit.xml` | Results for CI test reporting |
| `reports/run-summary.json` | One outcome per test, with each attempt underneath |
| `test-results/` | Failed UI screenshots and retained traces. The retry exercise uses `test-results-retry/` |

**Interview** — Would you add a sleep for a flaky test?

**Say** — “First I check the trace, request timing and test data. I wait for the actual UI outcome or response and repeat the test with retries disabled.”

- [ ] **Checkpoint** — I can explain why one test has two attempts and one final outcome.

### 13 Map GitHub Actions to Azure DevOps

**Goal** — Read a pipeline and explain what happens when a test fails.

**Open** — [GitHub workflow](.github/workflows/playwright.yml) → [Azure pipeline](azure-pipelines.yml) → [playwright.config.ts](playwright.config.ts#L4-L48).

| Step | GitHub Actions | Azure Pipelines example |
| --- | --- | --- |
| Prepare | Windows and Ubuntu quality jobs | Ubuntu Check job. NodeTool reads [.nvmrc](.nvmrc) |
| Check | Locked install, type check, lint, build | Same commands before Test can start |
| Run | Four project jobs | Matrix of api, chromium, firefox and webkit. Skip browser installation for api. Set `CI=true` |
| Diagnose | Upload reports even on failure | Publish JUnit results, copy the HTML, JSON and diagnostics, then publish a uniquely named artifact |

**Try in VS Code** — Find the Chromium matrix entry. Predict the command, then run `npm test -- --project=chromium --workers=2` locally. Check the XML path against `PublishTestResults@2`. This models the worker count. Locally retries still default to zero. To run Azure itself, an Azure DevOps project must connect the repository and select the existing YAML.

**Interview** — Do four jobs mean four agents will run at once?

**Say** — “The matrix creates four jobs. Available agents and parallel job capacity decide how many run together. Each active job has its own Playwright worker limit.”

- [ ] **Checkpoint** — I can find a failed project's results even when the test command exits with an error.

### 14 Run in Docker

**Goal** — Reproduce the test environment without installing browsers on the host.

**Open** — [package.json](package.json) → [Dockerfile](Dockerfile) → [.dockerignore](.dockerignore) → [playwright.config.ts](playwright.config.ts).

The **image** packages the runtime and files. A **container** is one run of that image. The Dockerfile takes Node 24 from the first stage and the matching Playwright 1.65.1 browser image from the second. `npm ci` installs the locked project packages. The demo and tests run together, so no host port mapping is needed. Keep the image tag aligned when updating Playwright.

**Try in VS Code** — With Docker running in Linux container mode, execute these commands from the repository root. Use a fresh container name if a previous run still exists.

```sh
docker build -t accounting-tests .
docker run --name invoice-run --init --shm-size=1g accounting-tests
docker cp invoice-run:/app/playwright-report ./docker-report
docker cp invoice-run:/app/reports ./docker-results
docker cp invoice-run:/app/test-results ./docker-diagnostics
docker rm invoice-run
npx playwright show-report docker-report
```

The default command runs the four smoke checks. Copy the reports before removing the stopped container, especially on failure. To practise both examples without retaining files, use `docker run --init --rm --shm-size=1g accounting-tests npm run test:practice`.

**Interview** — What did you configure as a test engineer?

**Say** — “I matched the browser image to Playwright, used the project's Node version, installed locked dependencies and made the run command and reports reproducible.”

- [ ] **Checkpoint** — I can explain why a report disappears when a container is removed too early.

### 15 Rehearse the interview

**Goal** — Write a small test from memory, diagnose a failure and explain the framework in one minute.

**Open** — [invoice data](tests/data/invoice-data.ts) → [API client](tests/api/accounting-api.ts) → [invoice table](tests/pages/components/invoice-table.ts) → [fixtures](tests/fixtures.ts) → [runner](playwright.config.ts) → [pipeline](azure-pipelines.yml).

**Try in VS Code · coding task** — On a local practice branch, open [zero-tax.spec.ts](exercises/zero-tax.spec.ts), keep the imports and test signature. Replace the body yourself. Save an $80.00 ZERO invoice through the shared API. Check the reference, customer, $0.00 tax, $80.00 total and Open status in the UI. Add another invoice whose customer name equals your first reference. Prove exactly one row matches. Run `npm run test:practice -- zero-tax.spec.ts` from the project root. Compare with the saved example and restore it.

**CI failure scenario** — The test passes alone but fails with two workers. The trace shows POST 201 and an empty table. Which session created the data? Compare the setup client with `signedInSession.api`, inspect the follow-up GET and check if another login replaced the cookie. Compare a one-worker run with two. If GET includes the invoice, inspect filters and row matching. Repeat after the fix with retries off. Avoid sharing raw cookies in logs.

**Interview** — Walk me through this framework.

**Say** — “I test a local accounting app through the UI and API. Each test gets its own login and invoice records. The workspace groups the form and table. My tests show the action and the expected business result. For example, I check the invoice POST and the displayed tax and total. I use API setup when another feature is under test. CI runs the API and browser projects separately. I use the first failing trace and the attempt summary to investigate failures.”

Be precise about what you ran yourself. Describe Azure and Docker as practice examples until you have used them.

- [ ] **Checkpoint** — I can code the task without autocomplete, diagnose the CI case and deliver the walkthrough in 60–90 seconds.

**Review next** — [Interview cheat sheet and scenario index](CHEAT-SHEET.md). Revisit only the unchecked lessons.

**Official references** — [VS Code navigation](https://code.visualstudio.com/docs/editing/editingevolved) · [Page objects](https://playwright.dev/docs/pom) · [Fixtures](https://playwright.dev/docs/test-fixtures) · [Shared API cookies](https://playwright.dev/docs/api/class-apirequestcontext) · [Locators](https://playwright.dev/docs/locators) · [Assertions](https://playwright.dev/docs/test-assertions) · [Events](https://playwright.dev/docs/events) · [Parallelism](https://playwright.dev/docs/test-parallel) · [CI and Azure](https://playwright.dev/docs/ci) · [Docker](https://playwright.dev/docs/docker) · [TypeScript object types](https://www.typescriptlang.org/docs/handbook/2/objects.html)
