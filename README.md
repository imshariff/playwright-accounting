# Playwright Accounting

**[Start here · 15 practical lessons](START-HERE.md)**  ·  [Interview cheat sheet](CHEAT-SHEET.md)

Create a $125.00 invoice, check $9.38 tax and explain why the total is $134.38. Then write an API test, debug a failed run and practise your framework walkthrough.

Ledger Lab is the local demo in [demo/](demo/). A ledger is the record of invoices and payments. Every login gets a separate, empty record. The USD sales tax examples are for practice.

## First run in VS Code

Open the folder containing [package.json](package.json) and [tsconfig.json](tsconfig.json). Use Node.js **24** and install the recommended Playwright Test and ESLint extensions.

```sh
node --version
npm ci --include=dev
npm run check
npx playwright install chromium
npm run test:invoice
npm run report
```

On Windows, use `npm.cmd` and `npx.cmd` if PowerShell blocks scripts. The VS Code task **Install and check project** runs the install and check commands. For unresolved imports, choose **TypeScript: Select TypeScript Version → Use Workspace Version** from a TypeScript editor, then restart the TypeScript server.

Open [the first invoice test](tests/ui/invoices.spec.ts) beside [Lesson 01](START-HERE.md#01-run-one-invoice-test). Stop the report server with Ctrl+C when finished.

## Pick a run

| Goal | Command |
| --- | --- |
| See all 62 executions | `npm test -- --list` |
| Run four quick checks | `npm run test:smoke` |
| Run 14 API cases without a browser | `npm run test:api` |
| Run 16 browser cases on Chromium | `npm run test:chromium` |
| Run both separate practice examples | `npm run test:practice` |
| Investigate a deliberate failure and retry | `npm run test:retry-demo` |
| Open interactive UI mode | `npm run test:ui` |
| Install all browsers, then run all projects | `npm run browsers` then `npm test` |

On supported Linux hosts use `npx playwright install --with-deps chromium firefox webkit` for browser libraries. The [runner](playwright.config.ts) starts the app, waits for `/health` and stops it after the run.

To explore manually run `npm run demo`, open [the local sign-in page](http://127.0.0.1:4173/login) and use `analyst@example.test` with `ledger-lab-demo`. Stop the manual server before testing on port 4173. To change ports in PowerShell, set `$env:ACCOUNTING_PORT = '4174'` first.

[GitHub Actions](.github/workflows/playwright.yml) · [Azure Pipelines example](azure-pipelines.yml) · [Docker](Dockerfile) · [MIT licence](LICENSE)
