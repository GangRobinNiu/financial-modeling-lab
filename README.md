# Financial Modeling Lab

**[Launch the live demo](https://gangrobinniu.github.io/financial-modeling-lab/)**

Financial Modeling Lab has three independent models. **Ledgerline — Synthetic SaaS** opens by default and forecasts 12 months of revenue and operating profit. **HubSpot — Public filings** and **Zoom — Public filings** each connect eight reported quarters to an editable income statement, balance sheet and cash flow statement. HubSpot estimates Q4 2026 and forecasts January–December 2027. Zoom combines three reported quarters with a forecast for Q4 FY2027, then projects all four quarters of FY 2028 through January 31, 2028. All projections are independent educational exercises.

The TypeScript calculation engine runs entirely in your browser. Adjust customer acquisition, churn, pricing or costs to compare scenarios and trace each result back to its inputs.

[Zoom walkthrough and sources](docs/zoom.md) · [HubSpot walkthrough and sources](docs/hubspot.md) · [Ledgerline architecture](docs/architecture.md) · [Ledgerline verification](docs/verification-report.md) · [Ledgerline performance](docs/performance.md)

![Base forecast with assumptions, performance trends and twelve monthly periods](docs/screenshots/base.png)

## Client-side architecture

The app uses **static hosting**. GitHub Pages serves a single HTML file with the JavaScript, styles, icons and fonts embedded. The browser executes the JavaScript that powers the interface, financial model and calculation engine. No application server, API or database is required.

```mermaid
flowchart TD
    Host[GitHub Pages] -->|Self-contained HTML file| UI
    subgraph Browser[Browser tab]
        UI[Assumptions and scenario controls] -->|Edited inputs| Model[Financial model]
        Model -->|Validated inputs| Engine[Calculation engine]
        Engine -->|Recalculated values| Results[Summary, chart and forecast table]
    end
```

**At build time**, Node.js runs the build tools. The TypeScript compiler checks types, Vite bundles the application as JavaScript and CSS in `dist/`, and the [offline packaging script](scripts/offline.ts) creates a self-contained HTML file.

**When you edit an assumption**, the [interface](src/main.ts) passes the change to the [financial model](src/model.ts). The model validates the inputs, and the [calculation engine](src/engine.ts) follows its dependency graph to update only the affected cells using decimal.js. Changing monthly churn recalculates 85 of 110 cells because each month's ending customer count feeds the next month. Changing fixed expenses recalculates just 25.

Each tab keeps its own scenarios in memory. The app sends no edits to the host, and reloading the tab restores the original presets.

## Launch

Use Node.js 24.12 and npm 11.6 or compatible later versions. Run from the project root. In PowerShell, use `npm.cmd` or `npx.cmd` if script execution is restricted.

```sh
npm ci
npm run build
npm run preview
```

Open the printed loopback URL, normally http://127.0.0.1:4173/. For development use `npm run dev` instead of preview. Stop the server with Ctrl+C. Installation requires package access. The app itself uses local assets only.

For offline use, open `dist/Ledgerline.html` in Chrome after running `npm run build`. The file embeds the app, font, icons and notices.

## Deployment

Each push to `main` triggers the [GitHub Pages workflow](.github/workflows/pages.yml). It runs unit tests, lint, type checking, the production build and Playwright tests in Chromium. If all checks pass, it publishes only `dist/Ledgerline.html` as `index.html`. You can [view runs or redeploy from main](https://github.com/GangRobinNiu/financial-modeling-lab/actions/workflows/pages.yml).

## Explore HubSpot

Select **HubSpot — Public filings** in the header. Click **Try +5% pricing** and inspect the annual revenue comparison. Reset, then set **Annual upfront** to 100 and compare Q1 2027 with the base. Revenue stays the same while collections and deferred revenue increase. Choose **Billing example** to follow one $1,200 contract. Click any statement amount to trace its inputs. **Reset scenario** affects HubSpot alone.

Run `npm run hubspot:import` to verify the frozen filing data and export `.local/hubspot/2026-Q3-v1/quarterly.csv` in whole USD. After a build, `npm run bench:hubspot` measures the offline file, initial load, model switch and recalculation. See the [HubSpot notes](docs/hubspot.md) for source links, model limitations and optional SEC verification.

## Explore Zoom

Select **Zoom — Public filings** in the header. Click **FY 2028 revenue** to trace its four forecast quarters. **FY 2027 revenue** combines reported February–October 2026 revenue with the forecast for November 2026 through January 2027. **FY 2026 actual** links to the prior year's 10-K. Set **Effective from** to **Q1 FY2028**, then choose **Try +5% pricing**. FY 2027 stays at its base values. Use **Compare scenarios** to see how revenue and cash change across FY 2028. **Reset scenario** restores only Zoom.

Run `npm run zoom:import` to validate the filing snapshot and export `.local/zoom/2026-10-v1/quarterly.csv` in whole USD and `review.json` with the calculation details. After a build, run `npm run bench:zoom` to measure load time and recalculation. The [Zoom walkthrough](docs/zoom.md) explains the dates, reported metrics, assumed Enterprise units and scenario results.

## Compare Ledgerline churn scenarios

With new subscriptions held constant, increasing monthly churn from 2% to 4% cuts annual operating profit by **$120,033.65**, or **28.98%**.

1. Start in **Base case**. Check $103,000 January revenue and $22,400 operating profit in the table.
2. Replace **Monthly churn** with **4**. Revenue and operating profit flatten. **Compare** shows the original base alongside the edited forecast, absolute deltas, percentage changes and the changed driver.
3. Close with Escape. Select February beginning customers, then January ending customers, then churned customers. Expand **Unrounded values** to see the stored values.
4. **Reset** restores the active preset. Optimistic and Downside retain separate edits in the tab. Reload to discard every edit. Downside changes acquisition as well as churn.

## Verify

The model and engine have no browser dependencies, so Node.js can run the same code in tests and benchmarks. An [independent calculation](tests/reference.ts) uses BigInt arithmetic to check the forecast month by month. The [benchmark](scripts/benchmark.ts) compares selective recalculation with a full pass across models of different sizes.

```sh
npm test
npm run lint
npx playwright install chromium
npm run e2e
npm run bench
```

### Test a UI change

`npm run e2e` type-checks and rebuilds the app, starts a local preview on port 4191, runs Playwright and closes the preview. On Windows, Playwright uses a detected Chrome installation, so you can skip the Chromium download. Set `PW_CHANNEL` to select a browser channel explicitly.

1. Write the expected behavior in a Playwright test. Run a single file with `npm run e2e -- tests/header.spec.ts` and verify the failure before editing the UI.
2. Make the change and rerun the same command. Inspect screenshots and failure traces in `test-results/` before the next run. Open a trace with `npx playwright show-trace <path-to-trace.zip>`.
3. Run the full suite with `npm run e2e`. Normal runs leave the [documentation screenshots](docs/screenshots) untouched. Set `UPDATE_DOCS=1` for a run to refresh them deliberately.

## Ledgerline assumptions and limits

The model uses six assumptions and synthetic data. It assumes one subscription price, constant monthly drivers, expected fractional customer counts and full-month billing on ending customers. The [preset inputs](data/original-assumptions.csv) and [monthly forecasts](data/monthly-forecast.csv) are sample exports.

The app has no collaboration, external integrations or arbitrary formula editor.
