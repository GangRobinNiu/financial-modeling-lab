# HubSpot three-statement exercise

The local app starts in Ledgerline. Choose **HubSpot — Public filings** in the header. Each model keeps independent edits until reload. The 2027 forecast starts with the [September 2026 Form 10-Q](https://www.sec.gov/Archives/edgar/data/1404655/000119312526447363/hubs-20260930.htm) filed November 4, 2026. The model displays eight consecutive reported quarters, Q4 2024 through Q3 2026. Q4 2026 is a separately labeled, fixed estimate. Its closing balances open the 2027 scenario. It is an independent teaching model. HubSpot did not provide the assumptions or endorse the projections.

## Explore the 2027 forecast

Click **Try +5% pricing** to set the price change to 5% from the selected effective quarter. With the other assumptions at their defaults and an effective date of Q1 2027, FY 2027 revenue increases from $4.135 billion to $4.248 billion. The uplift is smaller than 5% because only new and renewed contracts get the new rate. Select the annual figure to inspect its four quarters. FY 2026 estimated revenue is $3.713 billion, comprising the filed nine months plus $972.3 million modeled for Q4. It stays fixed.

Reset before either experiment.

1. Leave **View quarter** and **Effective from** on Q1 2027. Set **Annual upfront** to 100. Compare ending cash, deferred revenue and revenue. Choose **Billing example** to see why a customer paying $1,200 in January has received only $300 in service by March 31. The remaining $900 is a liability. By December both payment plans have produced $1,200 of cash and revenue.
2. Choose **Reset scenario**, then change **Churn at renewal** from 10 to 20. Choose **Compare quarters** and inspect subscription revenue, then monthly service, the signing cohort and losses. Set **Effective from** to Q3. Q1 and Q2 now match the original base. The base stays fixed even if you switch models.

These are reproducible Q1 2027 outputs in USD millions. Each experiment starts from the same base.

| Assumption | Revenue | Operating profit | Operating cash flow | Ending cash | Deferred revenue |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base | 997.97 | 121.16 | 232.24 | 1,895.10 | 977.89 |
| 5% price increase | 1,006.61 | 128.33 | 257.21 | 1,920.07 | 999.49 |
| 100% upfront | 997.97 | 121.16 | 638.35 | 2,301.20 | 1,409.91 |
| 20% churn at renewal | 982.33 | 108.18 | 187.06 | 1,849.92 | 938.80 |

Statement tables show USD thousands. The inspector shows dollars, precise values, source rows and direct dependencies. A dash means a zero denominator. Relative change uses the absolute base as denominator. Selecting **Cash and equivalents** on the balance sheet leads to closing cash including restricted cash, then opening cash and the cash flow components. Use **Back** to return through the chain and Escape to close.

## Where the data comes from

The [Q3 2026 snapshot](../data/hubspot/2026-Q3-v1.json) extends the preserved [2025 archive](../data/hubspot/2025-FY-v1.json). Both contain reviewed extractions of HubSpot, Inc. consolidated disclosures, SEC CIK 0001404655. Each filing includes an accession, URL, filing date, form and reporting end date. The first three 2024 reports are supporting inputs, retained for the opening cash balance, Q4 2024 annual subtraction and validation. The UI and quarterly CSV start with Q4 2024.

| Period | Filed | Primary filing |
| --- | --- | --- |
| 2024 Q1 | 2024-05-10 | [10-Q · 0000950170-24-057772](https://www.sec.gov/Archives/edgar/data/1404655/000095017024057772/hubs-20240331.htm) |
| 2024 Q2 | 2024-08-07 | [10-Q · 0000950170-24-092843](https://www.sec.gov/Archives/edgar/data/1404655/000095017024092843/hubs-20240630.htm) |
| 2024 Q3 | 2024-11-06 | [10-Q · 0000950170-24-122373](https://www.sec.gov/Archives/edgar/data/1404655/000095017024122373/hubs-20240930.htm) |
| 2024 Q4 | 2025-02-12 | [10-K · 0000950170-25-018873](https://www.sec.gov/Archives/edgar/data/1404655/000095017025018873/hubs-20241231.htm) |
| 2025 Q1 | 2025-05-08 | [10-Q · 0000950170-25-067055](https://www.sec.gov/Archives/edgar/data/1404655/000095017025067055/hubs-20250331.htm) |
| 2025 Q2 | 2025-08-06 | [10-Q · 0000950170-25-104104](https://www.sec.gov/Archives/edgar/data/1404655/000095017025104104/hubs-20250630.htm) |
| 2025 Q3 | 2025-11-05 | [10-Q · 0001193125-25-267056](https://www.sec.gov/Archives/edgar/data/1404655/000119312525267056/hubs-20250930.htm) |
| 2025 Q4 | 2026-02-11 | [10-K · 0001193125-26-046646](https://www.sec.gov/Archives/edgar/data/1404655/000119312526046646/hubs-20251231.htm) |
| 2026 Q1 | 2026-05-07 | [10-Q · 0001193125-26-212122](https://www.sec.gov/Archives/edgar/data/1404655/000119312526212122/hubs-20260331.htm) |
| 2026 Q2 | 2026-08-05 | [10-Q · 0001193125-26-335232](https://www.sec.gov/Archives/edgar/data/1404655/000119312526335232/hubs-20260630.htm) |
| 2026 Q3 | 2026-11-04 | [10-Q · 0001193125-26-447363](https://www.sec.gov/Archives/edgar/data/1404655/000119312526447363/hubs-20260930.htm) |

### Source mapping and scale

The [history builder](../src/hubspot/history.ts) maps raw entries to labels and links calculations to operands. Dollar statement amounts in the JSON are integers in thousands. The engine converts these once to USD. Costs and expenses are positive deductions. Other income, tax benefits or expenses, adjustments and cash flows carry their statement signs.

| Raw group | Source and time basis | Mapping |
| --- | --- | --- |
| `bs` | Consolidated balance sheet, period end | Cash and equivalents, net receivables, short and long investments, net equipment, total assets, payables, current and long deferred revenue, convertible notes, total liabilities and stockholders’ equity. Notes were noncurrent at March 2024. Sum both presentations if shown. The 2026 revolving credit notes explicitly confirm no outstanding borrowings at each quarter end. |
| `bs.restricted` | Restricted cash reconciliation in the notes | Included in other assets. The September 2026 cash flow reconciliation includes $2.703 million of restricted cash in addition to $1,121.342 million of cash and equivalents. Never add it again to assets. |
| `pl` and `ytd` | Consolidated operations, three months and Jan 1 through period end | Subscription, professional services and other, total revenue, total cost of revenue, gross profit, total operating expenses, operating income, total other income, tax and net income. |
| `cf` | Consolidated cash flows, Jan 1 through period end | Operating, investing, financing and currency effects. Group the individual adjustments and operating balance changes below. |
| `opening`, `closing` | Cash flow statement | Cash plus equivalents and restricted cash at the start of the calendar year and reporting date. The first opening balance is December 31, 2023. |
| `metrics` | September 2026 Form 10-Q, Item 2 operating results and cash flow statement | September 2026 and September 2025 customer counts, Q3 average subscription revenue per customer in USD, current and comparative nine-month equipment purchases in USD thousands. The archived 2025 Form 10-K supplies full-year equipment purchases. |

Noncash adjustments sum depreciation and amortization, stock compensation, separately disclosed restructuring charges, investment gains and impairments, deferred taxes, debt cost amortization, bond discount accretion and unrealized currency translation. The interim 2025 and 2026 cash flow statements omit a separate restructuring adjustment. The inspector marks it unavailable and sums disclosed rows. Operating balance changes cover receivables, prepaids and other assets, commissions, right-of-use assets, payables, accruals, leases and deferred revenue.

Historical other assets and other liabilities are the reported totals less the displayed components. Other assets include goodwill, software, commissions, intangibles, leases and prepaids. Other liabilities include accruals and leases. The forecast carries both groups forward independently. Neither group changes to force a balance.

### Quarter extraction and exceptions

Use balance sheet amounts as of each closing date. Start with reported discrete flows. Calculate Q2 and Q3 cumulative differences when needed, and Q4 as the full year less nine months. For example, 2025 Q4 revenue in thousands is 3,131,266 − 2,284,520 = 846,746. Cash flow opening balances carry the previous quarter’s closing total.

A few filed three-month amounts differ from consecutive cumulative amounts. The exact exceptions below are **cumulative difference minus filed quarter**, in USD thousands. Both values are retained and linked in the inspector. For closed years use the cumulative difference to preserve annual totals. In 2026 use reported three-month figures and link the cumulative difference for comparison. The FY 2026 estimate uses filed nine-month revenue, so it exceeds the sum of the four individual displayed quarters by $1,000 before rounding. The filings do not establish a cause for all differences, particularly the offsetting 2024 revenue categories. Finance review remains appropriate. No blanket tolerance is applied.

| Period | Exceptions |
| --- | --- |
| 2024 Q2 | Subscription −2, services +2, cost −1, gross +1, operating expenses +2, operating income −1, tax +1 |
| 2024 Q3 | Subscription −56, services +56, operating expenses +1, operating income −1, other income +1 |
| 2025 Q2 | Operating expenses +2, operating income −2, tax +2 |
| 2025 Q3 | Subscription −1, revenue −1, gross −1, operating income −1, tax +1 |
| 2026 Q2 | Cost −1, gross +1, operating income +1, other income −1 |
| 2026 Q3 | Services +1, revenue +1, cost +1 |

For Q3 2026, [filed revenue](https://www.sec.gov/Archives/edgar/data/1404655/000119312526447363/hubs-20260930.htm) is 947,565. Reported nine-month revenue of 2,740,301 less [six-month revenue](https://www.sec.gov/Archives/edgar/data/1404655/000119312526335232/hubs-20260630.htm) of 1,792,735 yields 947,566. The difference is visible in the inspector.

For Q3 2025, the [September 10-Q](https://www.sec.gov/Archives/edgar/data/1404655/000119312525267056/hubs-20250930.htm) shows 809,518 for three months and 2,284,520 for nine months. Subtracting 1,475,003 in the [June 10-Q](https://www.sec.gov/Archives/edgar/data/1404655/000095017025104104/hubs-20250630.htm) gives 809,517. Any unreviewed mismatch blocks a refresh.

## How the forecast works

The [shared engine](../src/engine.ts) sorts dependencies once. [HubSpot rules](../src/hubspot/model.ts) build independent base and scenario graphs. The [subscription schedule](../src/hubspot/subscriptions.ts) runs for 15 months beginning October 2026. The opening estimate uses the default drivers and all the same checks. Edits can take effect only in 2027. A change updates only the inputs from its effective quarter onward. The engine stages every affected result, checks the complete proposed state and commits only on success. The UI preserves invalid text and the last valid figures. Ledgerline continues to use its own [monthly model](../src/model.ts).

**Customers and price.** Split 311,704 opening customers into four renewal groups of 25,976 and eight of 25,975. Each group starts service on the first day of its month. From October 2027 onward, remove each expiring group from active service and offer renewal to its new and retained customers from 12 months earlier. At the start of each month, churn applies only to the renewing group. New customers join immediately. Ending customers equal opening customers plus additions less losses. The base assumes 10% annual churn at renewal. Using the increase from 278,880 customers in September 2025 and assumed annual losses gives approximately 5,333 additions per month. Actual gross additions and churn cannot be inferred separately. Expected counts retain fractions. The assumed $1,003.17 monthly starting rate approximates the reported $12,038 Q3 2026 average subscription revenue per customer treated as an annualized amount divided by 12. Each new or renewed contract locks its price for 12 months. A later price change leaves prior contracts unchanged.

**Service and invoices.** Monthly service is the value of unrenewed opening contracts plus each active new and renewed group. The assumed 50% annual share receives one invoice for twelve months, the rest monthly invoices. Opening current deferred revenue runs off with assumed monthly weights of 16, 15, 14, 12, 11, 9, 8, 6, 5, 3, 1 and 0 percent. The weights sum to 100%. The model removes revenue already prepaid from monthly invoicing and holds $5.480 million of opening long-term deferred revenue beyond the horizon as a simplifying assumption. Closing deferred revenue equals prior deferred revenue plus advance invoices less service earned against advances.

**Collections and expenses.** Collect September 2026 receivables in October 2026. Collect 80% of each invoice in the same month and the balance the following month. Assume no write-offs. Other revenue repeats the corresponding prior-year quarter and is collected immediately. Delivery costs start at 16.98% of revenue, approximating $608.954 million of trailing costs divided by $3,587.047 million of trailing revenue. A 10% change multiplies that ratio by 1.10. Operating expenses use the matching prior-year quarter, including the Q4 2026 estimate for Q4 2027, less the modeled noncash portion before applying the spending change. Pay prior payables and 90% of new cash expenses each quarter. Carry 10% as payables.

**Other movements.** For depreciation and amortization, stock compensation and capital expenditures, add the nine months of 2026 to FY 2025 and subtract the nine months of 2025. Use one quarter of each trailing annual total each modeled quarter. Allocate all modeled noncash charges to operating expenses and reduce equipment for all depreciation and amortization. Capital spending increases equipment. Add net income and stock compensation to equity. Apply a 25% tax on positive pretax income, paid immediately. Assume zero nonoperating income, financing and exchange movements. Hold debt, investments, restricted cash and grouped other balances flat. Negative cash indicates a funding need.

**Finance review.** The renewal distribution, churn, gross additions, contract price, billing mix, runoff, payment lags, expenditure allocation, capex, financing and simplified taxes are exercise assumptions. Review these and the historical exceptions before any decision use. In particular, collecting all opening receivables in October 2026 increases the opening estimate’s operating cash flow. The model omits contract-level data, separate software amortization, investment returns and future equity transactions.

## Reproduce or inspect the import

Run from the repository root with Node 24.12 or later and installed dependencies. PowerShell users can use `npm.cmd`.

```sh
npm run hubspot:import
npm test
npm run lint
npm run e2e
npm run bench:hubspot
```

The [Node importer](../scripts/hubspot-import.ts) normally validates the reviewed filing tables locally. It writes `quarterly.csv` in USD and `review.json` with raw inputs, tags, source accessions, amounts and formulas under `.local/hubspot/2026-Q3-v1/`. The browser bundles the versioned input directly and uses the same normalization. No network is needed to calculate. Opening an external filing link is optional.

For an API check, use `npm run hubspot:import -- --cache DIRECTORY` with `submissions.json` and `companyfacts.json` from the SEC. Alternatively set `SEC_USER_AGENT` to a genuine organization name and contact email per [SEC access guidance](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data) and run `npm run hubspot:import -- --live`. The importer requests [submissions](https://data.sec.gov/submissions/CIK0001404655.json) and [company facts](https://data.sec.gov/api/xbrl/companyfacts/CIK0001404655.json) sequentially with pacing. It checks the standard US GAAP tags listed in the script against the manual mapping. It matches CIK, form, accession, filing date, USD and exact instant or duration, collapses identical facts, ignores post-cutoff disclosures and stops on missing facts, conflicts or competing amendments. The live API returned HTTP 403 during initial acquisition. The three additional 2026 filings were read directly from the SEC filing pages. The reviewed original filing tables and simulated API fixtures were tested locally. Live tag coverage remains unverified.

The importer cannot overwrite a published snapshot. For another cutoff, retain v1, review the new filing metadata, raw tables, exceptions and controls under a new version, update period definitions and pin the reviewed input in a separate code change. Any future scheduled retrieval should stage a review artifact only. Deployment is separate.

## Verification record

- [Model tests](../tests/hubspot.test.ts) check every 2025 annual anchor, the cash bridge, the isolated billing contract, rollback, resets, invalid values, individual changes and combinations. Each of 1,427 inputs and calculated cells is compared with a fresh graph. The engine uses 96 significant decimal digits and requires exact identities before display rounding. Direct receipts less cash payments must match indirect operating cash flow.
- [Import tests](../tests/hubspot-import.test.ts) cover cutoff, amendments, conflicts, missing facts and source exports. The snapshot expands to 825 historical cells including supporting periods.
- [Browser tests](../tests/hubspot.spec.ts) initially detected the old February cutoff. The phone placement check also detected a wrapped comparison button. The updated checks cover the newest filing, Q4 estimate, FY 2027 price case, statement transitions, independent drafts and offline use. Screenshots were reviewed at 320, 390 and 1440px.
- Local verification of the three models passed 38 Node tests, lint, type checking, production packaging and 21 Playwright tests.
- The [benchmark](../scripts/hubspot-benchmark.ts) before adding Zoom on Windows with Node 24.12 and Chrome 159 measured a 418,436-byte offline file. Ten fresh pages in a single offline browser had a median load time of 121.1 ms and median first switch of 49.8 ms, including two animation frames. After 20 warmups, 200 alternating churn edits recalculated 300 cells with a median of 0.583 ms and p95 of 0.759 ms in Node. This includes reconciliation and excludes DOM rendering. Results vary by machine.
