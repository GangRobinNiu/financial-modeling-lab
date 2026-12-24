# Financial Modeling Lab

This project explores how to build a financial calculation engine in TypeScript and use it for planning and forecasting.

The first application, **Ledgerline**, models 12 months of revenue and operating profit for Orbit Labs, a fictional subscription business. Change customer growth, churn, pricing or costs, compare scenarios, and trace each result back to its inputs.

[Architecture](docs/architecture.md) · [Verification](docs/verification-report.md) · [Performance](docs/performance.md)

![Base forecast with assumptions, performance trends and twelve monthly periods](docs/screenshots/base.png)

## How the engine works

- The [financial model](src/model.ts) defines six assumptions and 110 calculated cells. Each month starts with the previous month's ending customer count.
- The [calculation engine](src/engine.ts) tracks dependencies between cells. Changing churn recalculates 85 of 110 cells. Changing fixed expenses recalculates 25.
- An [independent calculation](tests/reference.ts) uses integer arithmetic to check the forecast month by month. The [benchmark](scripts/benchmark.ts) compares selective recalculation with a full pass across models of different sizes.

## Launch

Use Node.js 24.12 and npm 11.6 or compatible later versions. Run from the project root. In PowerShell, use `npm.cmd` or `npx.cmd` if script execution is restricted.

```sh
npm ci
npm run build
npm run preview
```

Open the printed loopback URL, normally http://127.0.0.1:4173/. For development use `npm run dev` instead of preview. Stop the server with Ctrl+C. Installation requires package access. The app itself uses local assets only.

For offline use, open `dist/Ledgerline.html` in Chrome after running `npm run build`. The file embeds the app, font, icons and notices.

## Compare churn scenarios

With new subscriptions held constant, increasing monthly churn from 2% to 4% cuts annual operating profit by **$120,033.65**, or **28.98%**.

1. Start in **Base case**. Check $103,000 January revenue and $22,400 operating profit in the table.
2. Replace **Monthly churn** with **4**. Revenue and operating profit flatten. **Compare** shows the original base alongside the edited forecast, absolute deltas, percentage changes and the changed driver.
3. Close with Escape. Select February beginning customers, then January ending customers, then churned customers. Expand **Unrounded values** to see the stored values.
4. **Reset** restores the active preset. Optimistic and Downside retain separate edits in the tab. Reload to discard every edit. Downside changes acquisition as well as churn.

## Verify

```sh
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run e2e
npm run bench
```

To use installed Google Chrome instead of downloading Chromium, set `$env:PW_CHANNEL="chrome"` in PowerShell before `npm run e2e`, or run `PW_CHANNEL=chrome npm run e2e` in a POSIX shell. The suite starts its own preview on loopback port 4191, reads the current build and refreshes five [screenshots](docs/screenshots). Rebuild after source changes.

## Design and limits

TypeScript and decimal.js implement a typed dependency graph with 110 calculated cells per plan. A Vite client renders the forecast, line or bar chart and upstream formula links. The engine is independent of the DOM. A separate BigInt calculation checks the monthly results. The [preset inputs](data/original-assumptions.csv) and [monthly forecasts](data/monthly-forecast.csv) are sample exports.

The model uses synthetic data and assumes one subscription price, constant monthly drivers, expected fractional customer counts and full-month billing on ending customers. Edits live in the current browser tab and disappear on reload. The app has no collaboration, external integrations or arbitrary formula editor.
