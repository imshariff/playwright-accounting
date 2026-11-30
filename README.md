# playwright-accounting

Learn Playwright Test and TypeScript by automating **Ledger Lab**, an MIT-licensed, local tax and accounting demo included in this repository. Practice invoices, sales-tax rounding, payment reconciliation, CSV imports and exports, and asynchronous tax reports against a real HTTP server.

Start with one Chromium smoke test, then work through the test code and interview exercises in the [workflow and interview guide](WORKFLOW.md).

## 1. Set up in VS Code

Install **Node.js 24 LTS** and VS Code. Open the `playwright-accounting` folder that contains `package.json` and `tsconfig.json` and accept the recommended Playwright and ESLint extensions. From the Command Palette, run **Tasks: Run Task** and select **Install and check project**. The task installs the locked development dependencies and runs TypeScript and ESLint.

The terminal equivalent is below. In Windows PowerShell, use `npm.cmd` for these npm commands if script execution blocks `npm.ps1`.

```bash
node --version
npm ci --include=dev
npm run check
```

In a TypeScript file, accept VS Code's prompt to use the workspace TypeScript version, or run **TypeScript: Select TypeScript Version → Use Workspace Version**. If `page`, `accounting`, or `testInfo` is underlined and VS Code reports an implicit `any`, make sure the dependency install succeeded, then run **TypeScript: Restart TS Server**. Those types come from the installed Playwright package.

On macOS or Windows, install the three browser builds with `npm run browsers`. On a supported Linux distro, install the browsers and any missing system libraries with the command below. Playwright may request administrator permissions to install Linux libraries.

```bash
npx playwright install --with-deps chromium firefox webkit
```

For an API-only run, `npm ci --include=dev` is sufficient. To start with a single browser, install `chromium` with the applicable Playwright install command and run `npm run test:chromium`.

## 2. Run and debug

| Goal | Command |
| --- | --- |
| Check TypeScript and lint | `npm run check` |
| Run the four-case API and Chromium smoke set | `npm run test:smoke` |
| Run the complete API and three-browser suite | `npm test` |
| Run one browser | `npm test -- --project=firefox` |
| Run only HTTP API tests | `npm run test:api` |
| Run the CSV scenarios on Chromium | `npm test -- --project=chromium --grep @files` |
| Run a single spec in headed mode | `npm test -- tests/ui/navigation.spec.ts --project=chromium --headed` |
| Explore and step through tests in Playwright UI Mode | `npm run test:ui` |
| Repeat in parallel to look for intermittent failures | `npm test -- --repeat-each=3 --workers=4 --retries=0` |
| Run the isolated retry drill | `npm run test:retry-demo` |
| Open the latest standard HTML report | `npm run report` |

In VS Code, open **Testing**, select the Chromium profile, and run or debug a test from the gutter. For interactive debugging from a terminal, add `--debug` to a single-project command. The Playwright Inspector shows which locator actions and assertions are running.

Playwright starts the demo on `127.0.0.1:4173`, waits for `GET /health`, then shuts the server down after the run. To explore the demo manually, run `npm run demo` and open `http://127.0.0.1:4173`. Use the synthetic account below. Sign-in starts an empty ledger, and sign-out releases it.

| Field | Value |
| --- | --- |
| Email | `analyst@example.test` |
| Password | `ledger-lab-demo` |

Stop a manually started demo with Ctrl+C before running tests on the same port. Alternatively, set `ACCOUNTING_PORT` in the test terminal, for example `ACCOUNTING_PORT=4174 npm test` in Bash or `$env:ACCOUNTING_PORT = '4174'` followed by `npm test` in PowerShell.

## 3. Read the architecture

```mermaid
flowchart LR
    Specs["UI and API test specs"] --> Fixtures["Test-scoped fixtures"]
    Fixtures --> Pages["Page and component objects"]
    Fixtures --> Client["Typed API client"]
    Pages --> Browser["Browser and its cookie jar"]
    Browser --> Demo["Ledger Lab HTTP server"]
    Client --> Demo
    Demo --> Book["Ledger for the current session"]
    Specs --> Reports["HTML, JUnit, and run summary"]
```

| Path | Responsibility and reasoning |
| --- | --- |
| `tests/ui` | Business scenarios name the analyst action and check visible outcomes. `test.step` makes longer journeys readable in reports. |
| `tests/api` | Direct HTTP checks exercise currency boundaries, validation, session isolation, payment transitions, and the asynchronous tax contract. |
| `tests/pages` | Page objects own navigation and selectors. Composition lets the invoice, reconciliation, CSV, and tax sections evolve independently. |
| `tests/support/fixtures.ts` | Fixtures open a fresh ledger for each test. The UI fixture authenticates with `page.request` so API setup and browser actions see the same session. |
| `tests/support/accounting-api.ts` | A typed client names HTTP operations. Specs assert statuses and bodies, and the seeding helper checks that setup succeeded. |
| `tests/data` | A typed factory generates distinct references. Fixed tax expectations and versioned CSV files make calculations and imports reproducible. |
| `tests/reporters` | The custom JSON reporter records outcomes, attempts, workers, and attachment names. Playwright supplies HTML and JUnit alongside it. |
| `demo` | A TypeScript application supplies actual pages and HTTP routes. The in-memory ledger is scoped to the session cookie, so each test can create, pay, and reconcile the same reference independently. |
| `playwright.config.ts` | Test discovery, projects, timeouts, worker settings, diagnostics, and web-server lifecycle live together. |
| `exercises` and `playwright.retry.config.ts` | One deliberately flaky lesson shows retry behavior and retains evidence in its own report. |
| `.github/workflows/playwright.yml` | GitHub Actions type-checks, lints, and builds on Windows and Linux, then runs four independent test jobs and uploads their reports. |

The demo’s tax policy is 7.5% for standard invoices and 0% for zero-rated invoices, rounded per invoice to the cent. For `125.00` USD, the standard rate yields `9.38` USD in tax and `134.38` USD total. The tests assert these expected amounts independently of the app’s implementation.

## 4. Find the scenario you want to practice

| Scenario | Start here |
| --- | --- |
| Sign-in, invalid credentials, sign-out, and protected pages | `tests/ui/authentication.spec.ts`, `tests/api/session.spec.ts` |
| Scoped locators, form fill, dropdown selection, response matching, and screenshot attachments | `tests/ui/invoices.spec.ts` |
| Hover tooltip, search, checkbox toggles, and dismissing or accepting a confirm dialog | `tests/ui/invoices.spec.ts` |
| `frameLocator`, frame-to-parent selection, Enter submission, and open Shadow DOM | `tests/ui/integrations.spec.ts` |
| New tabs, shared cookies, and authenticated storage state | `tests/ui/navigation.spec.ts` |
| Native drag and drop, keyboard operation, and persisted payment reconciliation | `tests/ui/reconciliation.spec.ts` |
| Upload, download events, CSV parsing, atomic import, and fixture files | `tests/ui/documents.spec.ts`, `tests/api/documents.spec.ts` |
| Web-first assertions, bounded `expect.poll`, one-shot interception, and user retry | `tests/ui/tax-report.spec.ts`, `tests/api/tax-report.spec.ts` |
| Per-test data, parallel workers, retries, traces, and failure screenshots | `tests/support/fixtures.ts`, `exercises/retry.spec.ts` |

## 5. Read the evidence

- **HTML report** in `playwright-report/` shows each scenario, step, error, and attachment. It includes an explicit success screenshot for invoice creation and a parsed-and-verified CSV as an attachment.
- **JUnit XML** in `reports/junit.xml` is machine-readable for CI consumers. The custom `reports/run-summary.json` counts expected, unexpected, flaky, and skipped tests and records each attempt.
- **Traces and failure screenshots** appear in `test-results/` for failed UI attempts. Open a trace with `npx playwright show-trace <path-to-trace.zip>`.
- **Retry drill** produces `playwright-report-retry/`, `reports/retry-demo.json`, and `test-results-retry/`. Its deliberate first-attempt failure becomes a flaky result when retry one passes. Open it with `npx playwright show-report playwright-report-retry`.

The regular suite uses four workers and zero retries locally by default. CI uses two workers per job and one retry for evidence. A test that passes only on retry still fails the regular suite’s quality gate. CI uploads per-project reports even when tests fail. The exact commands, validation results, and interview questions are in the [workflow and interview guide](WORKFLOW.md).

## License

The framework and Ledger Lab demo are available under the [MIT License](LICENSE).
