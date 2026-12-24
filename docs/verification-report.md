# Verification report

Tested locally on 2026-12-23 with Node 24.12.0, TypeScript 7.1.2, Playwright 1.66.1 and installed Chrome 159.0.8154.113 on Windows x64. Reproduction instructions are in the [README](../README.md).

| Check | Observed result |
|---|---|
| npm test | 16 passed, 0 failed, 0 skipped |
| npm run typecheck | Passed |
| npm run lint | Biome completed without diagnostics |
| npm run build | TypeScript, Vite and standalone HTML assembly passed |
| npm run e2e with PW_CHANNEL=chrome | 5 passed, including file mode with network disabled |
| npm run bench | Four model sizes completed with count and profit assertions. See [results](performance.md). |

## Financial evidence

| January | Beginning | New | Churned | Ending | Revenue | Variable cost | Gross profit | Expenses | Operating profit |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Base | 1,000 | 50 | 20 | 1,030 | $103,000 | $20,600 | $82,400 | $60,000 | $22,400 |
| 4% churn | 1,000 | 50 | 40 | 1,010 | $101,000 | $20,200 | $80,800 | $60,000 | $20,800 |

| Metric | Base | 4% churn only | Difference | Relative |
|---|---:|---:|---:|---:|
| Annual revenue | $1,417,667.92 | $1,267,625.85 | −$150,042.07 | −10.58% |
| Annual operating profit | $414,134.34 | $294,100.68 | −$120,033.65 | −28.98% |
| Operating margin | 29.21% | 23.20% | −6.01 pp | −20.58% |
| Ending MRR | $132,292.49 | $109,682.26 | −$22,610.24 | −17.09% |

Deltas are calculated before presentation rounding. Profit loss equals 80% of the revenue loss before rounding because the variable cost share remains 20% and fixed costs are unchanged. Fixed expenses magnify the percentage drop in profit.

## Independent calculations

[reference.ts](../tests/reference.ts) imports no production code. It solves each month's surviving cohorts directly. With starting customers S, additions A and monthly retention r, the month t balance is S × rᵗ + A × (1 − rᵗ) / (1 − r). At r = 1 the balance is S + tA. This avoids reading the prior engine balance. Lost customers are inferred from the change in balances. Gross profit uses the retained share of revenue. Annual profit is computed from total revenue and twelve expense charges.

Integer cents, basis points and a 10⁶⁰ fixed-point scale cover the 54-place fractional bound. Margin is checked at displayed basis-point precision using integer rounding. [Model tests](../tests/model.test.ts) compare every one of 108 monthly cells and two annual sums exactly for eight fixtures, plus margin and MRR. The fixtures include base, churn-only, both other presets, zero churn with a five-cent price, complete churn with no additions, an irregular small loss-making company and a high-volume case with 0.01% churn.

Other assertions cover January base case results, arithmetic, repeated operands, reversed declaration order, invalid arity, missing references, cycles, division by zero, atomic rollback, decimal half cents, invalid inputs, repeated edits, scenario isolation, reset, month continuity and profit identities. Each driver and combined changes are compared to fresh full evaluations. A numerically unchanged update touches zero cells.

[Playwright](../tests/demo.spec.ts) exercises [base](screenshots/base.png), [churn](screenshots/churn.png), [comparison](screenshots/comparison.png), reset including both SVG paths, invalid draft recovery, zero-revenue margin, [cross-month inspection](screenshots/inspector.png), [narrow layout](screenshots/mobile.png), scenario switching, bars and local-file operation. The browser suite uses explicit expected display strings.

## Coverage limits

The reference calculation and the engine use the same financial assumptions. Agreement checks the arithmetic but cannot establish whether the assumptions fit a specific business. The tests cover a 12-month horizon and Chrome. Other browser engines, longer horizons, assistive technologies and multi-user workloads remain untested.
