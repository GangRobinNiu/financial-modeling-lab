import latest from "../../data/hubspot/2026-Q3-v1.json" with { type: "json" };
import archive from "../../data/hubspot/2025-FY-v1.json" with { type: "json" };
import { Graph, type ReadCell } from "../engine.ts";
import { Book } from "./book.ts";

// Keep the prior nine-month inputs needed for Q4 2024, outside the visible window.
export const snapshot = { ...archive, ...latest, filings: archive.filings.concat(latest.filings) };
const periods = snapshot.filings.map(
  (f) => `${f.end.slice(0, 4)}Q${Number(f.end.slice(5, 7)) / 3}`,
);
export const actuals = periods.slice(-8);
export const lastActual = "2026Q3";
export const estimate = "2026Q4";
export const forecast = ["2027Q1", "2027Q2", "2027Q3", "2027Q4"];
export const projected = [estimate, ...forecast];
export const lines: Record<string, string> = {
  sub: "Subscription revenue",
  other: "Professional services & other",
  revenue: "Revenue",
  cost: "Cost of revenue",
  gross: "Gross profit",
  opex: "Operating expenses",
  operating: "Operating income",
  nonop: "Other income, net",
  tax: "Income tax (expense) / benefit",
  net: "Net income",
  cash: "Cash and equivalents",
  ar: "Accounts receivable, net",
  investments: "Investments",
  ppe: "Property and equipment, net",
  otherAssets: "Other assets",
  assets: "Total assets",
  ap: "Accounts payable",
  deferred: "Deferred revenue",
  debt: "Debt outstanding",
  otherLiab: "Other liabilities",
  liabilities: "Total liabilities",
  equity: "Stockholders’ equity",
  total: "Liabilities + equity",
  noncash: "Noncash adjustments",
  working: "Changes in operating balances",
  ocf: "Operating cash flow",
  icf: "Investing cash flow",
  fin: "Financing cash flow",
  fx: "Exchange rate effect",
  opening: "Opening cash incl. restricted",
  closing: "Closing cash incl. restricted",
  restricted: "Restricted cash",
  short: "Short-term investments",
  long: "Long-term investments",
  deferredCurrent: "Current deferred revenue",
  deferredLong: "Long-term deferred revenue",
  debtLong: "Long-term convertible notes",
  da: "Depreciation and amortization",
  sbc: "Stock-based compensation",
  restructuring: "Restructuring",
  gain: "Gain on strategic investments",
  impairment: "Strategic investment impairment",
  deferredTax: "Deferred tax provision / benefit",
  debtDiscount: "Debt discount and issue cost amortization",
  accretion: "Bond discount accretion",
  currency: "Unrealized currency translation",
  deltaAr: "Change in receivables",
  prepaid: "Prepaid expenses and other assets",
  commission: "Deferred commissions",
  rou: "Right-of-use assets",
  deltaAp: "Change in payables",
  accrued: "Accrued expenses and other liabilities",
  lease: "Operating lease liabilities",
  deltaDef: "Change in deferred revenue",
  customers: "Ending customers",
  priorCustomers: "September 2025 customers",
  annualRate: "Annualized subscription revenue per customer",
  priorPurchases: "Equipment purchases · 9 months 2025",
  purchases: "Purchases of property and equipment",
};
const noncash = [
  "da",
  "sbc",
  "restructuring",
  "gain",
  "impairment",
  "deferredTax",
  "debtDiscount",
  "accretion",
  "currency",
];
const working = [
  "deltaAr",
  "prepaid",
  "commission",
  "rou",
  "deltaAp",
  "accrued",
  "lease",
  "deltaDef",
];
// Published YTD less previous YTD less discrete amount, in thousands. No blanket rounding tolerance.
export const differences: Record<string, Record<string, number>> = {
  "2024Q2": { sub: -2, other: 2, cost: -1, gross: 1, opex: 2, operating: -1, tax: 1 },
  "2024Q3": { sub: -56, other: 56, opex: 1, operating: -1, nonop: 1 },
  "2025Q2": { opex: 2, operating: -2, tax: 2 },
  "2025Q3": { sub: -1, revenue: -1, gross: -1, operating: -1, tax: 1 },
  "2026Q2": { cost: -1, gross: 1, operating: 1, nonop: -1 },
  "2026Q3": { other: 1, revenue: 1, cost: 1 },
};

// A new extraction for this version must match the reviewed rows, including optional ones.
function matchReviewed(value: unknown, ref: unknown, path: string) {
  if (ref && typeof ref === "object") {
    if (!value || typeof value !== "object") throw new Error(`${path} unavailable`);
    for (const [k, v] of Object.entries(ref))
      matchReviewed(Reflect.get(value, k), v, `${path}.${k}`);
    for (const k of Object.keys(value))
      if (!Object.hasOwn(ref, k)) throw new Error(`${path} unexpected ${k}`);
  } else if (ref !== value) throw new Error(`${path} expected ${ref}, received ${value}`);
}

function requireRows(path: string, table: object | undefined, keys: string[]) {
  for (const key of keys) {
    if (!table || !Number.isSafeInteger(Reflect.get(table, key)))
      throw new Error(`${path}.${key} unavailable`);
  }
}

// These controls also apply when loading the packaged file itself.
const incomeRows = [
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
];
const stockRows = [
  "cash",
  "ar",
  "short",
  "long",
  "ppe",
  "assets",
  "ap",
  "deferredCurrent",
  "deferredLong",
  "debt",
  "liabilities",
  "equity",
  "restricted",
];
const ends = ["03-31", "06-30", "09-30", "12-31"];
export function historyBook(data = snapshot) {
  const b = new Book();
  const { filings, ...metadata } = data;
  const { filings: pinned, ...expected } = snapshot;
  if (data !== snapshot) matchReviewed(metadata, expected, "Snapshot");
  if (
    data.cik !== "0001404655" ||
    data.scale !== 1000 ||
    data.unit !== "USD" ||
    data.scope !== "consolidated" ||
    data.basis !== "US GAAP" ||
    data.cutoff !== "2026-11-04" ||
    data.extends !== archive.version
  )
    throw new Error("Invalid reporting basis or cutoff");
  requireRows("Metrics", data.metrics, [
    "customers",
    "priorCustomers",
    "annualRate",
    "purchases",
    "priorPurchases",
  ]);
  if (filings?.length !== 11 || periods.at(-1) !== lastActual)
    throw new Error("Expected filings through 2026Q3");
  for (const [i, q] of periods.entries()) {
    const f = filings[i],
      prev = periods[i - 1],
      quarter = 1 + (i % 4);
    if (data !== snapshot) matchReviewed(f, pinned[i], q);
    requireRows(`${q}.bs`, f.bs, stockRows);
    if (i >= 1 && i <= 3) requireRows(`${q}.bs`, f.bs, ["debtLong"]);
    requireRows(`${q}.ytd`, f.ytd, incomeRows);
    if (quarter < 4) requireRows(`${q}.pl`, f.pl, incomeRows);
    const adjustments = noncash.filter((k) => k !== "restructuring" || i < 4 || i === 7);
    requireRows(`${q}.cf`, f.cf, [...adjustments, ...working, "ocf", "icf", "fin", "fx"]);
    requireRows(q, f, ["opening", "closing"]);
    if (
      f.filed > data.cutoff ||
      f.filed < f.end ||
      f.end !== `${2024 + Math.floor(i / 4)}-${ends[i % 4]}` ||
      f.url !==
        `https://www.sec.gov/Archives/edgar/data/1404655/${f.accession.replaceAll("-", "")}/hubs-${f.end.replaceAll("-", "")}.htm` ||
      filings.slice(0, i).some((other) => other.accession === f.accession) ||
      f.form !== (quarter === 4 ? "10-K" : "10-Q")
    )
      throw new Error(`${q} invalid filing`);
    const id = `${q}.`,
      y = `${id}ytd.`,
      span = quarter === 4 ? "Full year" : `${quarter * 3} months`;
    function report(key: string, k: string, v: number, table: string) {
      if (!Number.isSafeInteger(v)) throw new Error(`${q} unavailable ${k}`);
      b.input(key, v * data.scale, {
        label: lines[k],
        filing: i,
        detail: `${table} · ${v.toLocaleString("en-US")} USD thousands`,
      });
    }
    function discrete(k: string, target = id + k) {
      b.calc(
        target,
        {
          label: lines[k],
          detail:
            quarter === 4
              ? "Full year less the first nine months."
              : "Cumulative amount less the previous cumulative period.",
        },
        "subtract",
        y + k,
        `${prev}.ytd.${k}`,
      );
    }
    for (const [k, v] of Object.entries(f.bs)) {
      const debt = k === "debt";
      report(
        id + (debt ? "notes" : k),
        k,
        v,
        k === "restricted"
          ? "Restricted cash reconciliation"
          : debt
            ? q.startsWith("2026")
              ? "Revolving credit note · no outstanding borrowings"
              : "Balance sheet · convertible senior notes"
            : "Balance sheet",
      );
    }
    const group = (k: string, keys: string[]) =>
      b.calc(id + k, lines[k], "sum", ...keys.map((key) => id + key));
    group("investments", ["short", "long"]);
    group("deferred", ["deferredCurrent", "deferredLong"]);
    group("debt", f.bs.debtLong === undefined ? ["notes"] : ["notes", "debtLong"]);
    group("total", ["liabilities", "equity"]);
    b.calc(
      `${id}otherAssets`,
      {
        label: lines.otherAssets,
        detail:
          "Includes prepaid expenses and restricted cash, commissions, software, leases, goodwill, intangibles and remaining assets.",
      },
      "subtract",
      `${id}assets`,
      b.calc(
        `${id}identifiedAssets`,
        "Cash, receivables, investments and equipment",
        "sum",
        `${id}cash`,
        `${id}ar`,
        `${id}investments`,
        `${id}ppe`,
      ),
    );
    b.calc(
      `${id}otherLiab`,
      { label: lines.otherLiab, detail: "Accruals, lease obligations and remaining liabilities." },
      "subtract",
      `${id}liabilities`,
      b.calc(
        `${id}identifiedLiab`,
        "Payables, deferred revenue and debt",
        "sum",
        `${id}ap`,
        `${id}deferred`,
        `${id}debt`,
      ),
    );
    for (const [k, value] of Object.entries(f.ytd)) {
      report(y + k, k, value, `Operations · ${span}`);
      if (!f.pl) {
        discrete(k);
        continue;
      }
      const raw = f.pl[k as keyof typeof f.pl],
        delta = differences[q]?.[k];
      if (delta === undefined) report(id + k, k, raw, "Operations · three months");
      else if (q.startsWith("2026")) {
        // The current year is still open. Keep the filed three-month column as the headline.
        report(id + k, k, raw, "Operations · three months");
        const alternative = `${id}derived.${k}`;
        discrete(k, alternative);
        b.notes[id + k].comparison = alternative;
        b.notes[id + k].detail +=
          ". The cumulative difference varies by $1,000. The table uses the filed quarter until the full year is available.";
      } else {
        report(`${id}discrete.${k}`, k, raw, "Operations · three months");
        discrete(k);
        b.notes[id + k].comparison = `${id}discrete.${k}`;
        b.notes[id + k].detail +=
          ` The filed three-month figure differs. We use the cumulative difference (${delta > 0 ? "+" : ""}${delta} USD thousands vs. reported) to match annual totals. Cause unconfirmed.`;
      }
    }
    for (const [k, v] of Object.entries(f.cf)) report(y + k, k, v, `Cash flows · ${span}`);
    for (const [k, keys] of [
      ["noncash", adjustments],
      ["working", working],
    ] as const) {
      b.calc(
        y + k,
        {
          label: `${lines[k]} · ${span}`,
          detail:
            f.cf.restructuring === undefined && k === "noncash"
              ? "Restructuring unavailable separately. Includes only disclosed rows."
              : undefined,
        },
        "sum",
        ...keys.map((key) => y + key),
      );
    }
    for (const k of ["noncash", "working", "ocf", "icf", "fin", "fx"]) {
      if (quarter !== 1) discrete(k);
      else if (k === "noncash" || k === "working") b.calc(id + k, lines[k], "copy", y + k);
      else report(id + k, k, f.cf[k as keyof typeof f.cf] as number, "Cash flows · three months");
    }
    report(`${id}closing`, "closing", f.closing, "Cash flows · end of period");
    if (quarter === 1)
      report(`${id}opening`, "opening", f.opening, "Cash flows · prior December 31");
    else b.calc(`${id}opening`, lines.opening, "copy", `${prev}.closing`);
  }
  for (const [k, v] of Object.entries(archive.metrics)) {
    if (k === "purchases")
      b.input("2025Q4.purchases", v * data.scale, {
        label: lines[k],
        filing: 7,
        detail: `Cash flows · full year · ${v.toLocaleString("en-US")} USD thousands`,
      });
    else
      b.input(`2025Q4.${k}`, v, {
        label: lines[k],
        unit: k === "annualRate" ? "USD" : "customers",
        detail: `2025 Form 10-K · operating metrics · ${v.toLocaleString("en-US")} ${k === "annualRate" ? "USD" : "customers"}`,
        filing: 7,
      });
  }
  for (const [k, v] of Object.entries(data.metrics)) {
    const equipment = k === "purchases" || k === "priorPurchases";
    const unit = equipment || k === "annualRate" ? "USD" : "customers";
    const table = equipment
      ? `Cash flows · nine months to September ${k === "purchases" ? "2026" : "2025"}`
      : "MD&A · Q3 2026 subscription revenue and customers";
    b.input(`${lastActual}.${k}`, equipment ? v * data.scale : v, {
      label: lines[k],
      unit,
      filing: filings.length - 1,
      detail: `${table} · ${v.toLocaleString("en-US")} ${unit}${equipment ? " thousands" : ""}`,
    });
  }
  const g = new Graph(b.inputs, b.rules);
  checkHistory((id) => g.value(id), data);
  return b;
}

export function reconcile(read: ReadCell, q: string, k: string, ...operands: string[]) {
  const diff = operands.reduce(
    (v, key) => (key.startsWith("-") ? v.plus(read(key.slice(1))) : v.minus(read(key))),
    read(`${q}.${k}`),
  );
  if (!diff.isZero())
    throw new Error(`${q} ${k} vs ${operands.join(", ")} differs by ${diff.toFixed()}`);
}
export function statements(read: ReadCell, q: string, splitRevenue = true) {
  const eq = (k: string, ...keys: string[]) =>
    reconcile(
      read,
      q,
      k,
      ...keys.map((key) => (key.startsWith("-") ? `-${q}.${key.slice(1)}` : `${q}.${key}`)),
    );
  eq("assets", "liabilities", "equity");
  if (splitRevenue) eq("revenue", "sub", "other");
  eq("gross", "revenue", "-cost");
  eq("operating", "gross", "-opex");
  eq("net", "operating", "nonop", "tax");
  eq("ocf", "net", "noncash", "working");
  eq("closing", "opening", "ocf", "icf", "fin", "fx");
  eq("closing", "cash", "restricted");
}
function checkHistory(read: ReadCell, data: typeof snapshot) {
  for (const [i, q] of periods.entries()) {
    statements(read, q);
    if (i) reconcile(read, q, "opening", `${periods[i - 1]}.closing`);
    const f = data.filings[i];
    if (f.opening !== data.filings[i - (i % 4)].opening)
      throw new Error(`${q} cumulative opening cash`);
    for (const k of [...Object.keys(f.ytd), "noncash", "working", "ocf", "icf", "fin", "fx"]) {
      const year = periods.slice(i - (i % 4), i + 1);
      const derived = (p: string) => p.startsWith("2026") && differences[p]?.[k] !== undefined;
      reconcile(read, q, `ytd.${k}`, ...year.map((p) => p + (derived(p) ? ".derived." : ".") + k));
      const d = differences[q]?.[k];
      if (d !== undefined) {
        const difference = read(q + (derived(q) ? ".derived." : ".") + k).minus(
          read(q + (derived(q) ? "." : ".discrete.") + k),
        );
        if (!difference.eq(d * data.scale)) throw new Error(`${q} unreviewed difference ${k}`);
      }
    }
  }
}
