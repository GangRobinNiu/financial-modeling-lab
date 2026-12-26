import { actuals, historyBook, snapshot } from "../src/hubspot/history.ts";
import { importer } from "./filings.ts";
export { tags, selectFact } from "./filings.ts";
const quarterlyKeys = [
  "sub",
  "other",
  "revenue",
  "cost",
  "gross",
  "opex",
  "operating",
  "nonop",
  "tax",
  "net",
  "cash",
  "ar",
  "investments",
  "ppe",
  "otherAssets",
  "assets",
  "ap",
  "deferred",
  "debt",
  "otherLiab",
  "liabilities",
  "equity",
  "total",
  "noncash",
  "working",
  "ocf",
  "icf",
  "fin",
  "fx",
  "opening",
  "closing",
  "restricted",
];

const job = importer("hubspot", snapshot, 1, actuals, historyBook, quarterlyKeys);
export const { importEdgar, normalize } = job;
if (import.meta.main) await job.run();
