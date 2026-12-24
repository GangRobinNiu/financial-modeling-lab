# How a forecast changes

Orbit Labs is a fictional subscription business. The model answers a narrow question. What happens to operating profit if acquisition, retention, pricing or costs change? The forecast assumes a January–December 2027 calendar year and one USD subscription per customer.

| Driver | Base | Optimistic | Downside |
|---|---:|---:|---:|
| Starting customers | 1,000 | 1,000 | 1,000 |
| New customers each month | 50 | 70 | 30 |
| Monthly churn | 2% | 1% | 4% |
| Monthly subscription | $100 | $100 | $100 |
| Variable cost share | 20% | 20% | 20% |
| Monthly fixed operating expenses | $60,000 | $60,000 | $60,000 |

Optimistic and Downside both change acquisition and retention. To isolate the effect of churn, edit churn to 4% in Base case and leave new customers at 50 per month.

## Financial contract

For each month, beginning customers equal the previous ending balance, seeded with the starting count in January. Churned customers equal beginning customers × churn rate. Ending customers equal beginning customers + new customers − churned customers. New subscribers therefore first face churn next month.

Revenue equals ending customers × monthly subscription price. The model bills each survivor and each new customer a full month. Variable cost equals revenue × cost share. Gross profit equals revenue − variable cost. Operating profit equals gross profit − fixed operating expenses. Costs and churn are positive deductions. This simplified operating forecast omits proration, collections, deferrals, tax, expansion and contraction.

Annual revenue and operating profit sum the unrounded flows. Margin is 100 × annual profit / annual revenue. Ending monthly recurring revenue (MRR) equals December revenue because all revenue recurs. Comparisons subtract original base from working values. Relative changes divide that difference by original base and multiply by 100. Margin also has a percentage-point difference. Undefined ratios display a dash.

## Execution path

```mermaid
flowchart TD
  P[Preset and 12 month rules] --> G[Validate references and build reverse edges]
  G --> K[Kahn order and ranks]
  K --> F[Initial full evaluation]
  U[Edit or reset current draft] --> V{Six inputs valid?}
  V -->|No| H[Show error and retain previous results]
  V -->|Yes| D[Diff numeric inputs]
  D --> T[Visit descendants and sort by rank]
  T --> S[Stage new decimal values]
  F --> S
  S -->|Failure| H
  S -->|Success| C[Commit inputs and calculated values]
  C --> R[Summary, grid and SVG]
  C --> I[Trace formula and direct references]
  C --> B[Compare to original base]
  O[Separate unedited forecast] --> B
```

- [model.ts](../src/model.ts) defines validation, the six inputs and 108 monthly formulas plus two annual sums. Margin and MRR are derived on read, outside the 110-node count. The model imports no browser code.
- [engine.ts](../src/engine.ts) accepts named references and seven operations. Copy, sum, subtraction, multiplication, division, percentage of a value and customer roll-forward cover this model. There is no formula text parser, dynamic function construction or arbitrary execution. Invalid arity, missing references, blocked cycles and division by zero produce errors. Cycle diagnostics name blocked cells, which can include downstream cells.
- A graph construction pass counts only calculated parents, then drains zero-degree nodes in insertion order. This provides a stable rank per node in O(V + E) time and space. Edits walk reverse edges once per reached node, then sort the affected set by rank. For D affected cells the sort costs O(D log D). Staged reads prefer newly computed parents. A failed batch cannot partially change the committed forecast. The engine follows all reached edges even if an intermediate value happens to stay equal.
- Changing churn touches 12 lost, 12 ending, 11 subsequent opening balances, 48 financial cells and two totals. Fixed expense changes reach only 12 expense cells, 12 profits and one total. Equal numeric inputs cause no work. The UI redraws the small grid and chart on edit. Selective evaluation applies to the model.
- [main.ts](../src/main.ts) keeps separate drafts and models in tab memory. Reset restores the selected preset. A separate untouched forecast anchors comparison even after editing Base. [details.ts](../src/details.ts) renders the actual operation and references. Following a linked input moves upstream, including into a prior period.

## Precision boundary

Inputs are nonnegative. Counts are integers. Money and percentages allow two decimal places, up to 1,000,000 for counts and money and 100 for rates. Input strings are limited to 12 characters. Rates are entered as percentage points, so 2 means 2%. Inputs become decimal values from strings. decimal.js uses a private 96-significant-digit context and half-up rounding. Twelve factors with at most four fractional places each, a two-place price and a four-place cost factor need at most 54 fractional places. Annual totals under these limits need at most 15 integer places. There is no intermediate cent or customer rounding. Ratios can repeat and are evaluated to context precision.

The grid shows whole dollars and up to two decimal places for expected counts. Summary margin uses two places. The comparison and inspector show cents. Expand Unrounded values for stored decimals. Independent display rounding can create a one-cent difference between subtracting two displayed totals and the displayed delta. Only chart coordinates use floating point for the forecast values. Revisit the precision bound for longer horizons or new operations.

## Trade-offs

One TypeScript process for development and static assets for use keep the demonstration portable. Vite bundles the screen, and a small build step embeds assets for offline use. The build assumes one JS and CSS entry. There is no remote API, durable storage or cross-tab coordination. A structural formula change requires rebuilding the graph. A full pass can be faster for broad updates. See [measurements](performance.md).
