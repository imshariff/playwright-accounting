# Playwright Accounting

**[Start here · 15 short lessons](StartHere.md)**

Start with a login test. Create an invoice, check its tax and total, then use the API to prepare data for browser tests. The local demo uses a separate invoice list for every login.

## First run in VS Code

Open the folder containing [package.json](package.json). Use **Node.js 24** and the recommended Playwright Test and ESLint extensions. Run these commands in the terminal.

```sh
npm ci --include=dev
npm run check
npx playwright install chromium
npm run test:first
```

If PowerShell blocks scripts, use `npm.cmd` and `npx.cmd`. The runner starts the demo on port 4173 and stops it automatically.

Open [01-login.ui.spec.ts](tests/01-login.ui.spec.ts) and read **01-01**. Then follow [StartHere.md](StartHere.md) in order. Leave [demo/](demo/) closed while learning the tests.

## Run just what you need

| Goal | Command |
| --- | --- |
| First invoice | `npm run test:invoice` |
| One UI case by number | `npm run test:chromium -- --grep 05-02` |
| One API case by number | `npm run test:api -- --grep 04-05` |
| Four quick checks | `npm run test:smoke` |
| Two coding examples | `npm run test:practice` |
| List tests without running | `npm test -- --list` |
| Install all browsers, then run everything | `npm run browsers` then `npm test` |
| Open the last regular report | `npm run report` |

On supported Linux hosts use `npx playwright install --with-deps chromium firefox webkit` to include system libraries. There are 14 API cases and 18 UI cases on three browsers, giving **68 executions**. [Lesson 14](StartHere.md#14-investigate-a-retry) runs separately.

To explore manually, run `npm run demo`, open [the login page](http://127.0.0.1:4173/login) and expand **Demo credentials**. Stop that server with Ctrl+C before running tests on the same port.

[GitHub Actions](.github/workflows/playwright.yml) · [Azure Pipelines](azure-pipelines.yml) · [Dockerfile](Dockerfile) · [MIT licence](LICENSE)

<details>
<summary>Learning and verification checklist</summary>

- [x] One guide, three modules and 15 numbered files. Each test title starts with its case number.
- [x] Read the actions, data and expected result together. Follow the two-way navigation exercise in lesson 02.
- [x] Three support files cover the page object, authentication and API setup. The API tests call Playwright directly.
- [x] Run positive and negative UI and API cases, the isolation check, the retry exercise and the final coding task.
- [x] Keep the interview tasks practical. [Lesson 15](StartHere.md#15-rehearse-the-interview) covers coding, a CI failure and a one-minute walkthrough.
- [x] Check types, lint, build and all four Playwright projects. [GitHub Actions](https://github.com/imshariff/playwright-accounting/actions) also checks the Docker examples.
- [x] Review the Azure Pipelines example against its YAML schema. A live Azure run requires a connected Azure DevOps project.

</details>
