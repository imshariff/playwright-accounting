# Start here

After [setup](README.md#first-run-in-vs-code), open **one numbered file at a time**. In VS Code, press Ctrl+P and type `01-login`. In the file, `01-02` means lesson 01, case 02. Read the numbered comments from top to bottom. Each test runs independently. The numbers give you a reading order. Parallel runs can finish in any order.

| Module | What to practise |
| --- | --- |
| [1 · Write and debug a UI test](#module-1-write-and-debug-a-ui-test) | 01–02 · Login, invoice, locators, TypeScript and F12 |
| [2 · Understand and extend the framework](#module-2-understand-and-extend-the-framework) | 03–12 · API, fixtures, data and browser scenarios |
| [3 · Run and explain the suite](#module-3-run-and-explain-the-suite) | 13–15 · Isolation, traces, pipelines, Docker and mock interview |

Use the green **Run Test** button beside the case. For UI practice select Chromium. To debug, set a breakpoint with F9 and choose **Debug Test**. Undo practice edits after checking the result.

## Module 1. Write and debug a UI test

### 01 Sign in

**Open** [01-login.ui.spec.ts](tests/01-login.ui.spec.ts). Start with **01-01**, then **01-02**.

The demo calls its list of invoices and payments a **ledger**. Playwright supplies `page`, the browser tab. `getByLabel('Password')` finds the field, `fill` types into it and `click` submits the form. `await expect(...).toHaveText(...)` checks the visible result and retries while the UI updates. The only imported data is [demoCredentials](demo/contracts.ts#L38-L41).

**Try** — Change the expected error text in 01-01. Run `npm run test:first`, compare expected with received, then undo.

**Interview** — Why use a label? “It identifies the field the way a user sees it and avoids depending on the page layout.”

- [ ] I can point to the action and the assertion.

### 02 Create an invoice and follow the code

**Open** [02-invoice.ui.spec.ts](tests/02-invoice.ui.spec.ts#L12-L37) → [InvoicePage.ts](tests/InvoicePage.ts). Run `npm run test:invoice`.

A **subtotal** is the amount before tax. The demo charges 7.5% on $125.00, rounds tax to $9.38 and shows $134.38 as the total.

**Try** — Run **Debug Test** on 02-01. Read the four numbered steps first. The cleanup at the top runs last.

<details>
<summary>Follow the calls with F12, then come back with Find All References</summary>

Select each symbol in the first column and press F12. Use Alt+Left to return. Like a Serenity page object, the class holds reusable locators and actions. Here you go straight from the test to that class.

| Select in 02-01 | Where it leads | What runs |
| --- | --- | --- |
| `InvoicePage` in `new InvoicePage(page)` | [constructor](tests/InvoicePage.ts#L21-L31) | F12 opens the class on line 10. Find `constructor` on line 21. JavaScript creates one object. `this.page = page` stores the current tab. The constructor prepares locators. |
| `fillInvoice` on line 23 | [our method](tests/InvoicePage.ts#L38-L42) | The next action is `this.reference.fill(invoice.reference)`. Playwright types INV-101, River Books and 125.00 in order. |
| `reference` in `this.reference` | [locator assignment](tests/InvoicePage.ts#L24) | If F12 stops at the property declaration, search for `this.reference =`. The locator uses the Invoice reference label. |
| `taxCode` and `saveButton` | [form locators](tests/InvoicePage.ts#L27-L28) | The test calls Playwright `selectOption` and `click` directly. |
| `getRow` on line 31 | [our lookup](tests/InvoicePage.ts#L45-L47) | Playwright finds the [test ID set by the app](demo/browser/ledger.ts#L41-L45). The lookup returns a locator. |
| `toContainText` | [checks in the test](tests/02-invoice.ui.spec.ts#L32-L36) | Playwright checks the amounts. The `afterEach` hook at the top signs out last. |

**Go back from the browser action** — Select the enclosing method name `fillInvoice` in InvoicePage.ts. Use **Find All References** or Shift+F12. Choose 02-invoice line 23. The other calls are in 05-01, 05-02, 07-01, 08-01 and 14-01. For the assertion, find references on `getRow` and choose 02-invoice line 31.

**Watch it run** — Break on line 23. F11 steps into our method, F10 executes each fill, Shift+F11 returns. F12 only navigates. If it opens `.d.ts`, you found a library signature. Go back to our call. If it opens an export, follow its import. The application bundles `.js` files from [demo/browser](demo/browser/) using [esbuild](scripts/build-demo.mjs). Edit the `.ts` source.

</details>

**Read one line** — `await invoices.fillInvoice(invoice)` calls our method. `async` gives it a promise. TypeScript's `Promise<void>` means completion without a result. `await` waits before selecting the rate. `getRow` returns a locator immediately. In `async ({ page }) => { … }` the arrow defines the test function and `{ page }` takes the tab out of the supplied fixtures.

**Coming from Java?** The class uses the word `constructor` in place of the class name. Here `this` means the object you just created. The language supplies `constructor`, `this`, arrow functions, `async`, `await` and `Promise`. TypeScript checks types like `InvoiceFields`. Playwright supplies the tab and its actions.

**Which names belong to us?** All three test support files are here. The other numbered files are the cases themselves.

| Our code | Playwright underneath |
| --- | --- |
| [InvoicePage.ts](tests/InvoicePage.ts) · `open`, `fillInvoice`, `getRow` | `goto`, three calls to `fill`, and `getByTestId` |
| [fixtures.ts](tests/fixtures.ts) · `api`, `invoices`, `signIn`, `signOut` | `test.extend`, `use`, `post`, `delete`, `expect` |
| [createInvoice.ts](tests/createInvoice.ts) · `createInvoice` | `post`, `expect` for 201 and `json` |

**Interview** — Where is the validation? “The page object fills the form and finds the row. The test checks what the user should see.”

- [ ] I can reach the first fill and return to the exact test without searching for the title.

## Module 2. Understand and extend the framework

### 03 Make a request without a browser

**Open** [03-login.api.spec.ts](tests/03-login.api.spec.ts). **03-01** checks a guest request. **03-02** signs in, reads the session, signs out and tries again.

**Try** — Run `npm run test:api -- --grep 03-02`. Predict the four statuses before stepping through the test. They are 201, 200, 204 and 401.

**Interview** — Where is the cookie? “Playwright's request client saves it and sends it on later requests in the same session.”

- [ ] I can explain why the final GET returns 401.

### 04 Test tax rules with a loop

**Open** [04-invoices.api.spec.ts](tests/04-invoices.api.spec.ts) → [fixtures.ts](tests/fixtures.ts#L21-L30) → [createInvoice.ts](tests/createInvoice.ts).

Our `api` fixture signs in and gives you the Playwright request client. Its `post` and `get` methods are built in. **04-01 to 04-04** each use one row. On the first pass `example.subtotal` is `'125.00'`. The test sends STANDARD and expects 12500, 938 and 13438 cents. The loop registers four separate tests. **04-02** rounds 1.5 cents up to 2. **04-03** rounds 0.45 cents down to 0. **04-04** uses ZERO.

**04-05** checks a duplicate and **04-06** rejects extra decimals. We write `function createInvoice` because it stands on its own. It checks 201 for setup. Inside a class we write a method like `fillInvoice` without the word `function`. Use `api.post` directly when you need to check a different status. `await response.json()` reads the body. `response.status()` returns a number immediately.

**Try** — Copy the first row and give the copy ID `04-07`. Use STANDARD, `'0.07'` and expected cents 7, 1 and 8. Run `npm run test:api -- --grep 04-07` and undo.

**Interview** — Why store expected cents? “I calculate them independently so an application rounding bug can fail the test.”

- [ ] I can add a data row without changing the loop.

### 05 Use a fixture and set up data through the API

**Open** [05-invoices.ui.spec.ts](tests/05-invoices.ui.spec.ts) → [fixtures.ts](tests/fixtures.ts#L32-L41) → [InvoicePage.ts](tests/InvoicePage.ts).

**05-01** repeats 02-01 with API login. F12 on `invoices` may land on its type. Find `invoices: async` instead. `signIn(page.request)` runs first. `new InvoicePage(page)` creates the object. `await use(invoices)` supplies it to the test. `finally` signs out afterwards. `base.extend` and `use` belong to Playwright. We chose the fixture names and setup.

**Try** — Debug **05-02** with breakpoints in fixtures.ts on 34, 36, 37 and 39 and on the test's `createInvoice`. Watch the test run between 37 and 39. In **05-03**, use the same setup to search paid invoices.

Keep shared form locators in [InvoicePage.ts](tests/InvoicePage.ts). A one-off search box can stay in 05-03. A wrapper around every click would add another definition to visit.

**Interview** — Why `page.request`? “It shares browser cookies. A separate authenticated client would create the invoice in another session.”

- [ ] I can explain why the POST listener in 05-01 starts before Save and why we also check the UI.

### 06 Repeat a payment

**Open** [06-payments.api.spec.ts](tests/06-payments.api.spec.ts). **06-01** tries matching too early, records payment twice and then matches it to the invoice. That final match is called reconciliation.

**Try** — Inspect `paidInvoice`. In `{ ...invoice, status: 'Paid' }` spread copies fields and replaces the status. Compare both PUT replies and the final GET.

**Interview** — What is idempotency? “Repeating the same payment request leaves the same saved state.”

- [ ] I can explain Open, Paid and Reconciled.

### 07 Handle a browser confirmation

**Open** [07-payments.ui.spec.ts](tests/07-payments.ui.spec.ts). **07-01** cancels, confirms and drags the payment. **07-02** uses Enter and checks the API.

**Try** — Break at `dialog.dismiss()`. Inspect `question`, then continue. The first `page.once` cancels the dialog. The second accepts it. We use `let` because the first callback assigns the question later. Use `const` when the variable will keep the same value.

**Interview** — Why reload? “It checks whether the server kept the match after the screen was rebuilt.”

- [ ] I can distinguish a native dialog from an alert element on the page.

### 08 Choose the right wait

**Open** [08-tax.ui.spec.ts](tests/08-tax.ui.spec.ts). **08-01** enters an iframe. **08-02** finds a button in open Shadow DOM. **08-03** waits for the report. **08-04** returns one HTTP 503.

**Try** — Follow `times: 1` in 08-04. Run it and identify which click reaches the actual server.

**Interview** — Why no fixed sleep? “I wait for the visible result. That lets a quick response finish early and a slower one use the assertion timeout.”

- [ ] I can explain why the iframe needs a frame locator.

### 09 Poll a report

**Open** [09-report.api.spec.ts](tests/09-report.api.spec.ts). **09-01** starts a report and adds another invoice afterwards.

**Try** — Follow the job ID from the 202 reply to the repeated GET. Check why the final count is two.

**Interview** — Why repeat GET? “A new POST would start another job. I want the status of the first one.”

- [ ] I can distinguish an accepted request from a finished job.

### 10 Upload and download files

**Open** [10-files.ui.spec.ts](tests/10-files.ui.spec.ts) → [valid CSV](tests/data/invoices.csv) → [invalid CSV](tests/data/invalid-invoices.csv).

**Try** — Compare **10-01** with **10-02**. Find the bad amount on the second data row. Run `npm run test:chromium -- --grep 10-03`, then `npm run report`. In **10-03** open the attached export. Node's `readFile` reads text. The third-party `csv/sync` parser keeps the comma in Maple, Inc.

**Interview** — Why `testInfo.outputPath`? “It gives each attempt its own file path, so parallel downloads cannot overwrite each other.”

- [ ] I can explain why the download listener starts before the click.

### 11 Verify a complete CSV import

**Open** [11-files.api.spec.ts](tests/11-files.api.spec.ts) → [the app's import code](demo/ledger.ts#L86-L115).

**Try** — Compare **11-01** success, **11-02** invalid data and **11-03** duplicate reference. In `const [header, ...records] = rows`, rest collects all rows after the header. For this array, the same steps are `const header = rows[0]` and `const records = rows.slice(1)`.

**Interview** — Why query again after a failed import? “An error message alone cannot prove that no partial rows were saved.”

- [ ] I can explain the difference between 409 and 422 in these tests.

### 12 Compare tabs and contexts

**Open** [12-tabs.ui.spec.ts](tests/12-tabs.ui.spec.ts). **12-01** opens a preview. **12-02** compares restored login with a guest.

**Try** — Find which new context receives `storageState`. Predict which one goes to login.

**Interview** — Does a new tab start a new session? “Tabs in the same browser context share cookies. An independent context starts clean unless I give it saved state.”

- [ ] I can show where both manually created contexts are closed.

## Module 3. Run and explain the suite

### 13 Run in parallel

**Open** [13-isolation.api.spec.ts](tests/13-isolation.api.spec.ts) → [playwright.config.ts](playwright.config.ts) → [the demo session code](demo/api.ts#L42-L47).

**Try** — In **13-01** find the two customers using INV-101. Run `npm run test:chromium -- --workers=1` and then `npm run test:chromium -- --workers=2`. Compare times and failures.

**Interview** — Why can we reuse INV-101? “This demo creates a separate ledger per sign-in. In a shared tenant I would use unique references and clean up my own records.”

- [ ] I can explain the difference between a worker process and a shard that splits tests across commands.

### 14 Investigate a retry

**Open** [14-retry.spec.ts](tests/14-retry.spec.ts) → [retry config](playwright.retry.config.ts) → [GitHub workflow](.github/workflows/playwright.yml) → [Azure pipeline](azure-pipelines.yml) → [Dockerfile](Dockerfile).

**Try** — Run `npm run test:retry-demo`, then `npx playwright show-report playwright-report-retry`. Open **14-01** and the first attempt's trace. The test deliberately fails after saving an invoice. The retry starts empty. Only this exercise allows a flaky result.

| Where | What to explain |
| --- | --- |
| Local | Four workers, zero retries. `npm run report` opens the regular HTML report. |
| CI | Two workers per project, one retry. A retry-only pass fails the main run. Inspect `reports/junit.xml`, `reports/results.json` and failed traces in `test-results/`. |
| Azure | The YAML checks the build, then creates four project jobs. Available agents limit concurrency. Publish results even on failure. |
| Docker | The image packages Node 24 and matching browsers. A container runs a command from that image. With Docker running, use `docker build -t accounting-tests .` then `docker run --init --rm --shm-size=1g accounting-tests` for four smoke checks. |

To keep a Docker report, replace `--rm` with `--name invoice-run` and run `docker cp invoice-run:/app/playwright-report ./docker-report` before `docker rm invoice-run`.

**Interview** — Would you accept a retry pass? “I inspect the first trace and its network activity, reproduce the failure without retries and fix its cause.”

- [ ] I can identify the first failure and explain where CI publishes the evidence.

### 15 Rehearse the interview

**Open** [createInvoice.ts](tests/createInvoice.ts) → [InvoicePage.ts](tests/InvoicePage.ts). Read the [15-01 sample answer](tests/15-zero-tax.ui.spec.ts) only after trying the task.

**Try** — In a local practice branch, keep the imports and test signature of 15-01. Replace the body yourself. Use the browser's API session to save two invoices. For INV-101 use customer ZERO-101. For ZERO-101 use River Books, $80 and tax code ZERO. Open the workspace and check exactly one row by reference ZERO-101, zero tax, $80 total and Open status. Compare your solution and run `npm run test:chromium -- --grep 15-01`.

**CI scenario** — A POST returns 201 but the table is empty. Check whether setup used `page.request`. Inspect the following GET. If the invoice is missing, compare sessions. If it is present, check the filter and row locator. Repeat with one and two workers.

**Interview** — Walk me through the project. “I test a local accounting app through the UI and API. My fixture signs in separately for every test. I use one page object for shared invoice actions and keep the expected values in the test. I verify saved data through the API and visible results through the browser. CI runs separate projects and keeps traces for failed attempts.”

- [ ] I can code the task, diagnose the CI example and explain my design in one minute.

**Reference** · [VS Code navigation](https://code.visualstudio.com/docs/editing/editingevolved) · [Page objects](https://playwright.dev/docs/pom) · [Fixtures](https://playwright.dev/docs/test-fixtures) · [Locators](https://playwright.dev/docs/locators) · [API cookies](https://playwright.dev/docs/api/class-apirequestcontext) · [Assertions](https://playwright.dev/docs/test-assertions) · [CI](https://playwright.dev/docs/ci) · [Docker](https://playwright.dev/docs/docker)
