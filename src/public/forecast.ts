import { Graph, type ReadCell, type Check } from "../engine.ts";
import type { Book } from "../hubspot/book.ts";
import { reconcile, statements } from "../hubspot/history.ts";
export type Draft = Record<string, string>;
export type Drivers = Record<
  string,
  { label: string; value: string; min: number; max: number; detail: string }
>;
export function errors(s: Draft, drivers: Drivers, forecast: string[]) {
  const result: Record<string, string> = {};
  if (!forecast.includes(s.effective)) result.effective = "Select a forecast quarter.";
  for (const k of Object.keys(drivers)) {
    const { min, max } = drivers[k],
      raw = s[k],
      count = k === "newCustomers";
    const pattern = count ? /^\d{1,6}$/ : /^-?\d{1,3}(?:\.\d{1,2})?$/;
    if (typeof raw !== "string" || !pattern.test(raw) || Number(raw) < min || Number(raw) > max)
      result[k] = `${min} to ${max}${count ? ", whole numbers" : ", up to 2 decimals"}`;
  }
  return result;
}

function changes(s: Draft, drivers: Drivers, forecast: string[]) {
  const invalid = Object.entries(errors(s, drivers, forecast))[0];
  if (invalid) throw new Error(invalid.join(" · "));
  const values: Record<string, string> = {};
  for (const q of forecast)
    for (const k of Object.keys(drivers))
      values[`${q}.${k}`] = q < s.effective ? drivers[k].value : s[k];
  return values;
}

export function buildPeriod(
  b: Book,
  q: string,
  prior: string,
  lines: Record<string, string>,
  liability: "leaseLong" | "debt",
) {
  const local = (...keys: string[]) => keys.map((k) => q + k);
  const sum = (k: string, ...keys: string[]) => b.calc(q + k, lines[k], "sum", ...local(...keys));
  const sub = (k: string, a: string, c: string) =>
    b.calc(q + k, lines[k], "subtract", q + a, q + c);
  const adjust = (k: string, label: string, base: string, driver: string) => {
    const delta = b.calc(`${q + k}Delta`, `${label} adjustment`, "percent", base, q + driver);
    return b.calc(q + k, label, "sum", base, delta);
  };
  sum("revenue", "sub", "other");
  const baseline = b.calc(
    `${q}normalCost`,
    "Baseline delivery cost",
    "percent",
    `${q}revenue`,
    "costRate",
  );
  adjust("cost", lines.cost, baseline, "delivery");
  sub("gross", "revenue", "cost");
  sum("noncash", "da", "sbc");
  const cashBase = `${q}expenseBase`;
  adjust("cashSpend", "Cash operating expenses", cashBase, "spend");
  sum("opex", "cashSpend", "noncash");
  sub("operating", "gross", "opex");
  for (const k of ["nonop", "fin", "fx"]) b.calc(q + k, lines[k], "copy", "zero");
  const pretax = b.calc(`${q}pretax`, "Pretax income", "sum", ...local("operating", "nonop"));
  const taxable = b.calc(`${q}taxable`, "Positive pretax income", "positive", pretax);
  b.calc(`${q}tax`, lines.tax, "percent", taxable, "taxRate");
  sum("net", "pretax", "tax");
  const costs = b.calc(
    `${q}costs`,
    "Expenses settled in cash",
    "sum",
    ...local("cashSpend", "cost"),
  );
  b.calc(`${q}ap`, lines.ap, "percent", costs, "carry");
  b.calc(`${q}deltaAp`, lines.deltaAp, "subtract", `${q}ap`, `${prior}ap`);
  b.calc(`${q}deltaAr`, "Decrease in receivables", "subtract", `${prior}ar`, `${q}ar`);
  b.calc(`${q}deltaDef`, lines.deltaDef, "subtract", `${q}deferred`, `${prior}deferred`);
  sum("working", "deltaAr", "deltaAp", "deltaDef");
  sum("ocf", "net", "noncash", "working");
  b.calc(`${q}opening`, lines.opening, "copy", `${prior}closing`);
  sum("closing", "opening", "ocf", "icf", "fin", "fx");
  for (const k of ["restricted", "investments", "otherAssets", liability, "otherLiab"])
    b.calc(
      q + k,
      { label: lines[k], detail: "Held at the previous quarter’s closing balance." },
      "copy",
      prior + k,
    );
  sub("cash", "closing", "restricted");
  const before = b.calc(
    `${q}beforeDa`,
    "Equipment before depreciation",
    "subtract",
    `${prior}ppe`,
    `${q}icf`,
  );
  b.calc(
    `${q}ppe`,
    { label: lines.ppe, detail: "Simplification allocating all D&A to equipment." },
    "subtract",
    before,
    `${q}da`,
  );
  sum("assets", "cash", "ar", "investments", "ppe", "otherAssets");
  sum("liabilities", "ap", "deferred", liability, "otherLiab");
  b.calc(`${q}equity`, lines.equity, "sum", `${prior}equity`, ...local("net", "sbc"));
  sum("total", "liabilities", "equity");
}
export function checkPeriods(
  read: ReadCell,
  projected: string[],
  lastActual: string,
  immediateOther = true,
) {
  for (const [i, q] of projected.entries()) {
    const p = `${projected[i - 1] ?? lastActual}.`,
      here = `${q}.`;
    statements(read, q);
    reconcile(read, q, "opening", `${p}closing`);
    reconcile(read, q, "equity", `${p}equity`, `${here}net`, `${here}sbc`);
    reconcile(read, q, "ar", `${p}ar`, `${here}invoices`, `-${here}collections`);
    reconcile(read, q, "deferred", `${p}deferred`, `${here}advance`, `-${here}earned`);
    // Independent direct cash check against the indirect cash flow statement.
    reconcile(
      read,
      q,
      "ocf",
      `${here}collections`,
      ...(immediateOther ? [`${here}other`] : []),
      `-${here}costs`,
      `${here}ap`,
      `-${p}ap`,
      `${here}tax`,
    );
  }
}

export class PublicForecast {
  readonly notes: Book["notes"];
  readonly drivers: Drivers;
  readonly forecast: string[];
  private readonly base: Graph;
  private readonly scenario: Graph;
  constructor(book: Book, drivers: Drivers, forecast: string[], validate: Check, draft: Draft) {
    this.drivers = drivers;
    this.forecast = forecast;
    this.notes = book.notes;
    this.base = new Graph(book.inputs, book.rules, validate);
    this.scenario = new Graph(
      { ...book.inputs, ...changes(draft, drivers, forecast) },
      book.rules,
      validate,
    );
  }
  value(id: string, base = false) {
    return (base ? this.base : this.scenario).value(id);
  }
  rule(id: string) {
    return this.scenario.rule(id);
  }
  update(draft: Draft) {
    this.scenario.update(changes(draft, this.drivers, this.forecast));
  }
  get recalculated() {
    return this.scenario.recalculated;
  }
}
