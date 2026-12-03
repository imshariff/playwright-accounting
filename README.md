# playwright-accounting

Practice Playwright and TypeScript with **Ledger Lab**, the local tax and accounting demo included in this repository. Create invoices, record and reconcile payments, import and export CSVs, and verify sales-tax reports through the browser and the HTTP API.

Start with one runnable test and use the exact case titles to find each interview topic. [Learning guide and test index](PLAYWRIGHT-LEARNING-GUIDE.md) · [Playwright cheat sheet](PLAYWRIGHT-CHEAT-SHEET.md) · [Framework workflow](WORKFLOW.md)

## Start in VS Code

Install **Node.js 24 LTS** and open the folder containing `package.json` and `tsconfig.json`. Accept the recommended Playwright and ESLint extensions. In the Command Palette, choose **Tasks: Run Task → Install and check project**, then select the workspace TypeScript version when prompted.

The terminal equivalent is below. In Windows PowerShell, use `npm.cmd` if script execution blocks `npm.ps1`.

```bash
node --version
npm ci --include=dev
npm run check
```

For Chromium practice, run `npx playwright install chromium`. To run all three browsers, use `npm run browsers` on Windows or macOS. On a supported Linux distro, use `npx playwright install --with-deps chromium firefox webkit` to set up the browser libraries. The API project runs after npm installation and uses no browser.

If VS Code shows implicit `any` errors on `page`, `signedIn`, or `testInfo`, check that dependency installation succeeded. Run **TypeScript: Select TypeScript Version → Use Workspace Version**, then **TypeScript: Restart TS Server** if the diagnostics remain.

## Run your first scenario

```bash
npm test -- tests/ui/invoices.spec.ts --project=chromium --grep @smoke
npm run report
```

Open the taxable invoice test in the HTML report. Follow the named steps from entering a `125.00` USD subtotal to checking `$9.38` tax and a `$134.38` total. Set a breakpoint inside `InvoiceForm.fillInvoiceFields` and choose **Debug Test** in VS Code to see which field each `await` fills.

| Goal | Command |
| --- | --- |
| Discover tests by project | `npm test -- --list` |
| Run the quick API and Chromium smoke set | `npm run test:smoke` |
| Run HTTP tests only | `npm run test:api` |
| Run 14 API cases and 16 UI scenarios on each browser | `npm test` |
| Practice the complete payment journey | `npm test -- tests/ui/payments.spec.ts --project=chromium` |
| Run the upload, download, and CSV API cases | `npm test -- --grep @files` |
| Step through a single Chromium spec with the Inspector | `npm test -- tests/ui/payments.spec.ts --project=chromium --debug` |
| Explore test steps and traces live | `npm run test:ui` |
| See a first-attempt failure and fresh retry | `npm run test:retry-demo` |

Playwright starts the demo on `127.0.0.1:4173`, waits for `GET /health`, then shuts it down after the suite. To explore manually, run `npm run demo` and open `http://127.0.0.1:4173`. Sign in as `analyst@example.test` with `ledger-lab-demo`. Sign-in creates an empty ledger and sign-out releases it. Stop the manual server with Ctrl+C before running Playwright on the same port, or set a different `ACCOUNTING_PORT` for the test run.

## Find the code

```
demo/                     Local app, HTTP routes, and accounting rules
tests/
  api/                    HTTP scenarios and the shared accounting API client
  ui/                     Browser scenarios grouped by user workflow
  pages/                  Login and workspace page objects
    workspace/            Locators and actions for each workspace section
  data/                   Invoice drafts, tax examples, and CSV fixtures
  fixtures.ts             Sign-in and cleanup for each test
  reporters/              JSON summary of outcomes and attempts
exercises/                The opt-in retry exercise
playwright.config.ts      Server lifecycle, test projects, and diagnostic settings
.github/workflows/        Windows and Linux checks and hosted test matrix
```

```mermaid
flowchart LR
    Specs["UI and API specs"] --> Session["Per-test session fixture"]
    Specs --> Steps["Named steps and assertions"]
    Session --> Browser["Browser page and section objects"]
    Session --> Client["HTTP client"]
    Browser --> Demo["Ledger Lab server"]
    Client --> Demo
    Demo --> Ledger["Ledger for this session"]
    Steps --> Reports["HTML, JUnit, and JSON results"]
```

Specs show the action and expected outcome. Page objects hold selectors and actions that need coordination. API methods return HTTP responses for the test to inspect. Fixtures handle login and logout, so tests can run in parallel with separate ledgers.

## Read the results

- Open the HTML report with `npm run report`. Test steps include the invoice screenshot and the downloaded CSV.
- CI publishes an HTML report, JUnit XML, JSON summary, and test output for each project. Run summaries include individual attempts and their worker indices.
- Playwright captures screenshots and traces for failed UI attempts. Run `npx playwright show-trace <path-to-trace.zip>` to inspect one.
- The retry exercise has its own report and artifacts. Open it with `npx playwright show-report playwright-report-retry`.

GitHub Actions checks TypeScript, lint, and the demo build on Windows and Linux, then runs API, Chromium, Firefox, and WebKit as independent jobs. The local suite uses four workers and zero retries by default. CI uses two workers and one retry per job, and a test that passes only on retry fails the regular quality gate.

## License

The framework and demo use the [MIT License](LICENSE).
