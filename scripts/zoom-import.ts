import { actuals, zoomHistory, snapshot, income, balance } from "../src/zoom/history.ts";
import { importer } from "./filings.ts";
// Zoom's fiscal year starts on February 1.
const job = importer("zoom", snapshot, 2, actuals, zoomHistory, [
  ...income,
  ...balance,
  "noncash",
  "working",
  "ocf",
  "icf",
  "fin",
  "fx",
  "opening",
  "closing",
]);
export const { importEdgar, normalize } = job;
if (import.meta.main) await job.run();
