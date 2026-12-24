# UI changes

Use a test-first Playwright loop for every UI change in this repository.

1. Before editing the UI, add or update a focused test in `tests/*.spec.ts` for the requested behavior. Include desktop and narrow phone sizes for layout changes. Check what people see and can do, including placement and interaction when relevant.
2. Run the focused test, for example `npm run e2e -- tests/header.spec.ts`. Confirm it fails for the expected reason. If it already passes, check what the test misses or whether the behavior already exists.
3. Make the smallest change that addresses the failure. Rerun the focused test. Inspect the error, screenshot and trace in `test-results/` on failure, fix the cause and repeat. Keep the acceptance criteria intact. Do not hide regressions with retries, arbitrary delays or weaker assertions.
4. Review screenshots at the relevant sizes. Run `npm test`, `npm run lint` and the full `npm run e2e` suite before reporting success. The last command type-checks, builds and starts its own preview. Use `npm.cmd` in PowerShell where needed.
5. Report the observed failure, what changed, the final results and any remaining blockers. Local checks and remote deployment are separate.
