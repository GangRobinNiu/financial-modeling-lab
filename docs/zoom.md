# Zoom Communications · FY 2027 and FY 2028 forecast

Open `dist/Ledgerline.html` and select **Zoom — Public filings** in the header. The model starts with eight historical quarters of Zoom Communications, Inc. (Nasdaq ZM, CIK 0001585521). The forecast is an independent teaching example. Zoom has not supplied the assumptions or endorsed the projections.

## Try the model

1. Click **Revenue** in the **Oct 2026** column to find the source. The table shows $1,290,638 thousand. The inspector and CSV give the same amount in whole dollars.
2. Click **FY 2027 revenue**. The two inputs are nine months of filed revenue and the forecast for the remaining three months. Click **FY 2026 actual** for the previous year's 10-K.
3. Choose **Cash flow** and inspect **Opening cash incl. restricted** in Q4 FY2027. Follow the previous quarter's closing cash directly to the October filing.
4. With **Effective from** set to **Q4 FY2027**, use **Try +5% pricing**. Online subscriptions reprice monthly and existing Enterprise contracts keep their prices until renewal. A 5% price increase raises Q4 revenue by $31.507 million in this scenario. Since Q1–Q3 are already reported, full-year revenue rises by the same dollar amount, or about 0.6%.
5. Choose **Reset scenario**, then set **Annual upfront** to 100. Open **Compare scenarios**. The model earns the same revenue with more cash collected and more deferred revenue. **Billing example** shows how a $1,200 November invoice leaves $900 deferred after January.
6. Reset and change **Online monthly churn** to 4.5%. Monthly replacement sales stay fixed, so Online revenue shrinks. Switch companies and return to Zoom to check that the edit is still there. Reloading the page discards drafts.

**View quarter** selects the period shown in the summary cards. **Effective from** sets when the entire set of scenario edits begins. Starting a scenario in Q1 FY2028 leaves Q4 FY2027 at its base values. Moving the start date changes the timing of all edits together.

### FY 2028 scenarios

Set **Effective from** to **Q1 FY2028** and select **Try +5% pricing**. Click **FY 2028 revenue**, then choose one of the four quarters to inspect its inputs. Comparing scenarios shows the change to each quarter. Switching to **Cash flow** lets you trace the opening balance for Q1 FY2028 back to the January 2027 close.

The base case projects $5,371.427 million in FY 2028 revenue, 5.2% above the FY 2027 estimate. Each row below changes one assumption from February 2027 onward. Amounts are in millions of USD. Cash is the January 31, 2028 balance excluding restricted cash. Annual flows use the unrounded quarterly amounts.

| Scenario | Revenue | Operating income | Net income | Operating cash flow | Ending cash |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base | 5,371.427 | 1,438.780 | 1,079.085 | 1,544.061 | 2,957.781 |
| Price change +5% | 5,559.491 | 1,584.793 | 1,188.595 | 1,693.222 | 3,106.941 |
| Annual upfront 100% | 5,371.427 | 1,438.780 | 1,079.085 | 2,399.459 | 3,813.179 |
| Enterprise churn at renewal 20% | 5,203.924 | 1,308.731 | 981.548 | 1,369.976 | 2,783.696 |
| Online monthly churn 4.5% | 5,188.648 | 1,296.870 | 972.652 | 1,441.189 | 2,854.909 |

### FY 2027 scenarios

Each row changes one assumption starting in Q4 FY2027, the default start quarter. The change continues into FY 2028. Amounts are in millions of USD.

| Scenario | FY 2027 revenue | Q4 revenue | Q4 operating income | Q4 operating cash flow | Q4 closing deferred revenue |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base | 5,108.125 | 1,301.264 | 327.402 | 625.749 | 1,234.689 |
| Price change +5% | 5,139.632 | 1,332.771 | 351.864 | 659.478 | 1,252.795 |
| Annual upfront 100% | 5,108.125 | 1,301.264 | 327.402 | 966.154 | 1,596.821 |
| Enterprise churn at renewal 20% | 5,094.702 | 1,287.841 | 316.981 | 587.431 | 1,201.132 |
| Online monthly churn 4.5% | 5,092.115 | 1,285.254 | 314.972 | 617.645 | 1,234.689 |

## Dates and source data

Zoom's [Form 10-Q for October 2026](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000173/zm-20261031.htm) defines **FY 2027** as the year ending January 31, 2027. It runs from February 1, 2026 through January 31, 2027. FY 2028 runs from February 1, 2027 through January 31, 2028. HubSpot uses a December year-end, so the two models cover different dates.

| Quarter | Service months | Revenue in USD millions | Basis |
| --- | --- | ---: | --- |
| Q1 FY2027 | Feb–Apr 2026 | 1,239.006 | Reported |
| Q2 FY2027 | May–Jul 2026 | 1,277.217 | Reported |
| Q3 FY2027 | Aug–Oct 2026 | 1,290.638 | Reported |
| Q4 FY2027 | Nov 2026–Jan 2027 | 1,301.264 | Base forecast |
| Q1 FY2028 | Feb–Apr 2027 | 1,318.544 | Base forecast |
| Q2 FY2028 | May–Jul 2027 | 1,336.496 | Base forecast |
| Q3 FY2028 | Aug–Oct 2027 | 1,352.434 | Base forecast |
| Q4 FY2028 | Nov 2027–Jan 2028 | 1,363.954 | Base forecast |

**FY 2027 revenue** combines $3,806.861 million reported for the first nine months with $1,301.264 million of projected Q4 revenue. The base result is $5,108.125 million, up 4.9% from $4,868.769 million in the [FY 2026 Form 10-K](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000030/zm-20260131.htm). Both totals are independently checked against their four quarterly amounts before display rounding.

The statements show eight historical quarters from Q4 FY2025 through Q3 FY2027, followed by five projected quarters. In each **historical** January column, quarterly income and cash flows equal the full fiscal year less the preceding nine months. The October 2024 filing supplies the first subtraction. Balance sheet amounts use each period's closing snapshot. The October 31, 2026 balances open the forecast. January 31, 2027 closing balances carry directly into Q1 FY2028. The model checks FY 2028 revenue against service earned across all twelve months.

The [reviewed snapshot](../data/zoom/2026-10-v1.json) uses amounts from the original SEC statements and notes in thousands of USD. The cutoff is the [November 24, 2026 filing](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000173/0001585521-26-000173-index.htm). The [history code](../src/zoom/history.ts) converts the inputs to dollars, separates year-to-date flows into quarters and reconciles the statements. The operating metrics come from management's discussion in the [October 2026 Form 10-Q](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000173/zm-20261031.htm).

| Period ended | Filed | Original SEC filing |
| --- | --- | --- |
| 2024-10-31 (supporting only) | 2024-11-26 | [10-Q · 0001585521-24-000260](https://www.sec.gov/Archives/edgar/data/1585521/000158552124000260/zm-20241031.htm) |
| 2025-01-31 | 2025-02-28 | [10-K · 0001585521-25-000042](https://www.sec.gov/Archives/edgar/data/1585521/000158552125000042/zm-20250131.htm) |
| 2025-04-30 | 2025-05-23 | [10-Q · 0001585521-25-000090](https://www.sec.gov/Archives/edgar/data/1585521/000158552125000090/zm-20250430.htm) |
| 2025-07-31 | 2025-08-22 | [10-Q · 0001585521-25-000141](https://www.sec.gov/Archives/edgar/data/1585521/000158552125000141/zm-20250731.htm) |
| 2025-10-31 | 2025-11-25 | [10-Q · 0001585521-25-000202](https://www.sec.gov/Archives/edgar/data/1585521/000158552125000202/zm-20251031.htm) |
| 2026-01-31 | 2026-02-27 | [10-K · 0001585521-26-000030](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000030/zm-20260131.htm) |
| 2026-04-30 | 2026-05-22 | [10-Q · 0001585521-26-000071](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000071/zm-20260430.htm) |
| 2026-07-31 | 2026-08-26 | [10-Q · 0001585521-26-000121](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000121/zm-20260731.htm) |
| 2026-10-31 | 2026-11-24 | [10-Q · 0001585521-26-000173](https://www.sec.gov/Archives/edgar/data/1585521/000158552126000173/zm-20261031.htm) |

### Check one quarter

For October 2026, all figures here are in thousands of USD.

- Operating income of 317,736 leads to net income of 312,405 after investment gains or losses, other income and tax. Historical consolidated revenue is taken directly from the filing. The Enterprise and Online split is an estimate used to start the projection.
- Operating cash flow equals nine-month cash flow of 1,604,246 less six-month cash flow of 1,016,361, or 587,885. The indirect calculation gives the same result from net income of 312,405 plus noncash adjustments of 318,580 less 43,100 in operating balance changes.
- Opening cash of 948,548 plus 587,885 from operations less 184,404 invested, 429,582 used in financing and 1,437 of exchange losses gives 921,010. This includes 899,631 of cash and equivalents and 21,379 of restricted cash. Restricted cash is already in other assets on the condensed balance sheet.
- Assets of 13,556,184 equal liabilities of 2,216,190 plus equity of 11,339,994. Investments combine marketable securities and strategic investments. Other assets and other liabilities group the remaining filing lines. Long-term lease liabilities are shown separately.

## How each month feeds the statements

The [Zoom model](../src/zoom/model.ts) calculates 15 months of service from November 2026 through January 2028 in sequence. It shares the [contract and invoice schedule](../src/hubspot/subscriptions.ts) and [statement calculations](../src/public/forecast.ts) with HubSpot. Click a calculated amount to follow its inputs. The seven editable assumptions are monthly Enterprise additions, renewal churn, Online monthly churn, price change, delivery cost change, operating spend change and the annual upfront share.

**Enterprise.** Zoom reported that Enterprise accounted for 62.4% of revenue in the October 2026 quarter, up from 60.3% a year earlier. For teaching purposes one Enterprise unit represents an assumed $1,000 of monthly service. Dividing $1,290,638,000 × 62.4% by three months and $1,000 gives about 268,453 opening units. These are modeled equivalents. The filing does not supply that count or price. The base assumes 10% annual churn at renewal and 4,008 additions per month, approximating the growth in equivalents plus replacement of annual losses.

The model spreads opening renewals over 12 months. Each month it subtracts expected churn from the units due for renewal, adds new units and prices this group for 12 months. Fractional losses represent an expected value. Of the 268,453 opening units, 67,114 are due to renew in Q4 FY2027 and 201,339 remain on their original contracts at year-end.

The model assumes 20,134 of these remaining units reach renewal each month from February through September 2027 and the last 40,267 in October. This timing keeps the opening prepaid service within the value of contracts awaiting renewal. Zoom does not provide this schedule. From November 2027, contracts signed or renewed twelve months earlier become eligible, replacing the expiring contracts once. The monthly revenue total includes all active groups plus opening contracts awaiting renewal.

**Online.** The remaining 37.6% of the October quarter implies $161,759,963 per month. The base uses Zoom's reported 2.8% Online average monthly churn for the quarter. Each month the model subtracts churn from the previous recurring revenue and adds fixed replacement sales equal to 2.8% of the opening monthly amount. A price change applies to that month's service without compounding.

**Invoices and cash.** By default 50% of new and renewed Enterprise service is billed annually upfront. The rest and all Online service are billed monthly. The model collects opening receivables in November and 80% of each new invoice in its billing month, with 20% collected the following month. Deferred revenue increases with new advances and decreases as the service is earned. The model assumes that 16%, 14% and 13% of the $1,504.946 million opening current deferred balance is earned in November, December and January, respectively. From February to September 2027 the remaining 57% is earned at assumed monthly shares of 11.7%, 10.4%, 9.1%, 7.8%, 6.5%, 5.2%, 3.9% and 2.4% of the original current balance. The model checks that the release never exceeds service from opening Enterprise contracts. New advance invoices follow their own twelve-month schedule. The opening noncurrent balance of $14.737 million stays fixed.

**Expenses and cash flow.** Trailing twelve-month cost of revenue divided by revenue gives a 22.36% delivery cost share. Monthly estimates from that same period are $156.827 million in cash operating expenses, $11.066 million in depreciation and amortization, $59.740 million in stock compensation and $7.444 million in equipment purchases. The forecast treats both noncash charges as operating expenses, allocates all depreciation and amortization to equipment and adds stock compensation to equity. Each period settles opening payables, pays 90% of new cash costs and pays assumed tax of 25% on positive pretax income. The remaining costs become payables.

The forecast holds investments, restricted cash, long-term leases and other assets and liabilities flat. It excludes future investment gains, interest, currency moves, financing and investing beyond equipment purchases. These assumptions simplify the cash forecast considerably, particularly for a business with a large investment portfolio.

## Reproduce and verify

From the project root with Node 24.12 or later and dependencies installed, use `npm.cmd` in PowerShell if needed.

```sh
npm run zoom:import
npm test
npm run lint
npm run e2e
npm run bench:zoom
```

The [importer](../scripts/zoom-import.ts) validates the frozen tables offline and writes `.local/zoom/2026-10-v1/quarterly.csv` in USD and `review.json` with the sources and calculations. It does not update the snapshot automatically. To review a new cutoff, preserve this snapshot and check the new filings, fiscal periods, metric definitions, assumptions and reconciliations together.

For an optional API cross-check, run `npm run zoom:import -- --cache DIRECTORY` with [submissions](https://data.sec.gov/submissions/CIK0001585521.json) saved as `submissions.json` and [company facts](https://data.sec.gov/api/xbrl/companyfacts/CIK0001585521.json) as `companyfacts.json`. The live option `npm run zoom:import -- --live` requires an identifying `SEC_USER_AGENT` with organization and contact email. The [shared importer](../scripts/filings.ts) checks selected standard tags against the filing metadata and periods. The API path was tested with fixtures only. The historical values were taken directly from the listed filings.

[Model tests](../tests/zoom.test.ts) verify the fiscal calculations, statement identities, cash reconciliation, the full 15-month schedule, annual renewals, the FY 2028 starting balances, deferred revenue and scenario isolation. They compare every cell after each edit to a full recalculation. [Browser tests](../tests/zoom.spec.ts) exercise the model at 320, 390 and 1440 pixels and switch among all three companies offline.

The local suite passed 38 Node tests and 21 browser tests, lint, type checking and packaging. The [benchmark](../scripts/hubspot-benchmark.ts) measured a 450,810-byte standalone file on Windows with Node 24.12 and Chrome 159. Over ten offline pages, median load was 135.7 ms and the median first switch to Zoom was 49.8 ms. After 20 warmups, 200 alternating renewal churn edits recalculated 395 of 1,340 cells in Node at a median 0.746 ms and p95 0.934 ms. Recalculation includes reconciliation and excludes browser rendering. Timings vary by machine.
