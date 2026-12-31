# Playwright Accounting

**[Start here — 15 practical lessons](StartHere.md)**

A local invoice application and a Playwright + TypeScript test suite for Senior SDET interviews. Learn by reading, running and extending one test at a time.

## First run in VS Code

Open the folder containing [package.json](package.json). Use Node.js 24 and install the recommended VS Code extensions.

```sh
npm ci --include=dev
npm run check
npx playwright install chromium
npm run test:first
```

If PowerShell blocks scripts, use `npm.cmd` and `npx.cmd`. Playwright starts and stops the demo automatically.

## Where to look

| File or folder | Purpose |
| --- | --- |
| [tests/01-login.ui.spec.ts](tests/01-login.ui.spec.ts) through [tests/15-zero-tax.ui.spec.ts](tests/15-zero-tax.ui.spec.ts) | Numbered scenarios, in learning order |
| [tests/pages/](tests/pages/) | Page objects for login, invoice workspace, its tax and documents sections, and the preview tab |
| [tests/fixtures.ts](tests/fixtures.ts) | Signed-in API client and invoice page object; cleanup |
| [tests/createInvoiceViaApi.ts](tests/createInvoiceViaApi.ts) | Create test data using POST |
| [tests/data/](tests/data/) | Two sample CSV files |
| [playwright.config.ts](playwright.config.ts) | Browsers, test discovery, workers and reports |
| [demo/](demo/) | The application under test. Leave this folder closed during the first lessons. |

UI tests call methods such as `await loginPage.signIn(email, password)`. Those methods use Playwright locators and actions. Assertions against returned locators stay in the test. API tests use Playwright's request client directly.

## Run just what you need

| Goal | Command |
| --- | --- |
| Login error (01-01) | `npm run test:first` |
| First invoice (02-01) | `npm run test:invoice` |
| Duplicate handling (05-01) | `npm run test:chromium -- --grep 05-01` |
| API duplicate (04-05) | `npm run test:api -- --grep 04-05` |
| Quick checks | `npm run test:smoke` |
| Coding examples | `npm run test:practice` |
| List tests | `npm test -- --list` |
| All browsers | `npm run browsers` then `npm test` |
| Last HTML report | `npm run report` |

For Linux browser system dependencies use `npx playwright install --with-deps chromium firefox webkit` on a supported host. The normal suite has 13 API cases and 15 UI cases on three browsers (58 executions). [Lesson 14](StartHere.md#14-debug-a-ci-failure) runs separately because it deliberately fails once.

To explore manually, run `npm run demo`, open [login](http://127.0.0.1:4173/login) and expand **Demo credentials**. Stop the server before running tests on the same port.

[GitHub Actions](.github/workflows/playwright.yml) · [Azure Pipelines](azure-pipelines.yml) · [Dockerfile](Dockerfile)

## Requirement and review checklist

The page objects are split by visible area so the class names tell you where to look. The previous mixed locator-and-method style and four overlapping scenarios have been reduced. The standalone duplicate API check, invalid CSV API check, invoice save and payment matching lessons remain. The extra payment cancellation/keyboard case, duplicate CSV conflict case, redundant UI import failure and repeated invoice-save scenario are outside the shortened learning suite.

| Requirement | Status | Evidence |
| --- | --- | --- |
| Simple structure | Done | Flat numbered tests, one pages folder, fixtures and one API setup helper. No step libraries or base page inheritance. |
| Readable test cases and data | Done | Numbered comments and small scenarios. Explicit invoice values and expected results together. Four overlapping cases removed. |
| Consistent POM | Done | UI locators and actions live in pages. Business assertions stay visible. API requests, browser-context lifecycle and test-specific route mocking remain native Playwright calls. |
| Traceability | Done | Lessons 01, 02 and 05 explain F12, Find All References and the fixture setup sequence. |
| Learning sequence | Done | Three modules, 15 ordered lessons with numbered cases, exercises, questions and checkpoints. |
| Senior interview focus | Done | Positive/negative cases, data-driven API tests, browser events, storageState, CI/retry diagnosis and coding exercise. |
| Industry standards | Done | Auto-waiting locators, isolated sessions, test-specific state, teardown and CI reports. |
| Documentation | Done | This README and [StartHere.md](StartHere.md) link directly to real code. |

Final review lenses — Senior SDET (data and cleanup), Playwright expert (locators, waits and POM), TypeScript mentor (explicit types and short functions), interviewer (practical scenarios), learner (numbered steps and direct method navigation).

Verification commands: `npm run check`, `npm run build:demo`, `npm test`, `npm run test:retry-demo`. [Actions results](https://github.com/imshariff/playwright-accounting/actions) show CI evidence. Azure YAML is included as a working example; a live Azure run requires a connected project.
