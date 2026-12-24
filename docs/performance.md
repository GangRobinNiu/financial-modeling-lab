# Recalculation measurements

Run `npm run bench` after installation. [benchmark.ts](../scripts/benchmark.ts) uses Node's performance clock and exposed garbage collector. Recorded on 2026-12-23 with Node 24.12.0, Windows x64 10.0.26300, AMD Ryzen 9 5900X, 24 logical CPUs and 16 GiB RAM.

| Calculated cells | Initial ms | Full ms | One churn edit ms | Cells edited downstream | All plans edited ms | Heap Δ MiB |
|---:|---:|---:|---:|---:|---:|---:|
| 110 | 0.484 | 0.150 | 0.217 | 85 | 0.194 | 0.069 |
| 990 | 3.816 | 1.281 | 0.229 | 85 | 1.676 | 0.620 |
| 10,010 | 42.407 | 9.722 | 0.257 | 85 | 11.334 | 6.267 |
| 99,990 | 537.591 | 112.823 | 0.438 | 85 | 163.442 | 64.650 |

The harness warms up once with nine plans, then takes column medians of five fresh graphs per size in one process. It packs 1, 9, 91 or 909 independent copies of the annual model into one graph. Each has six inputs excluded from the cell count. Construction includes rule generation, dependency ordering and first evaluation. The heap delta estimates retained JS heap across construction with forced GC before both readings. It excludes peak allocation and native memory.

Each trial changes one plan's churn from 2% to 4%, recalculates the entire graph at those inputs, checks the edited plan's profit agrees and then changes every plan to 3% churn in one batch. The full pass evaluates the entire cell count. The batch evaluates 85 × plan count. Full pass time excludes parsing an edit. The browser, SVG rendering, persistence, concurrency and network are outside this benchmark.

**Interpretation.** On one plan a full pass was faster. A localized edit stayed small as unrelated plans were added. Editing every plan made traversal and sorting expensive enough to exceed the full pass. Future work should measure a range of connected models and determine when to switch to a full pass. These short local medians establish neither tail latency nor production capacity.
