import snapshot from "../../data/zoom/2026-10-v1.json" with { type: "json" };
import { Graph } from "../engine.ts";
import { Book } from "../hubspot/book.ts";
import { lines as shared, reconcile, statements } from "../hubspot/history.ts";

export { snapshot };
export const actuals = [
  "2025-01",
  "2025-04",
  "2025-07",
  "2025-10",
  "2026-01",
  "2026-04",
  "2026-07",
  "2026-10",
];
export const lastActual = "2026-10";
// Three quarters of FY 2027 were reported by the October cutoff. FY 2028 starts in February.
export const fy2028 = ["2028Q1", "2028Q2", "2028Q3", "2028Q4"];
export const forecast = ["2027Q4", ...fy2028];
export const lines: Record<string, string> = {
  ...shared,
  sub: "Enterprise revenue proxy",
  other: "Online revenue proxy",
  customers: "Enterprise account equivalents",
  securities: "Marketable securities",
  strategic: "Strategic investments",
  leaseLong: "Noncurrent lease liabilities",
  gain: "Strategic investment gains / losses",
  interest: "Other income, net",
  nonop: "Nonoperating income, net",
  taxExpense: "Provision for income taxes",
  enterpriseShare: "Enterprise revenue share",
  priorEnterpriseShare: "Prior October Enterprise share",
  onlineChurn: "Online monthly churn",
};
export const income = ["revenue", "cost", "gross", "opex", "operating", "nonop", "tax", "net"];
export const balance = [
  "cash",
  "ar",
  "investments",
  "ppe",
  "otherAssets",
  "assets",
  "ap",
  "deferred",
  "leaseLong",
  "otherLiab",
  "liabilities",
  "equity",
  "total",
  "restricted",
];
const cashFlow = ["ocf", "icf", "fin", "fx", "purchases"];
const periods = ["2024-10", ...actuals];

function match(row: unknown, reference: unknown, id: string) {
  if (reference && typeof reference === "object") {
    if (!row || typeof row !== "object") throw new Error(`${id} missing`);
    for (const [key, v] of Object.entries(reference))
      match(Reflect.get(row, key), v, `${id}.${key}`);
    for (const key of Object.keys(row))
      if (!Object.hasOwn(reference, key)) throw new Error(`${id} unexpected ${key}`);
  } else if (row !== reference) throw new Error(`${id} differs from the reviewed filing`);
}

export function zoomHistory(data = snapshot) {
  if (data !== snapshot) match(data, snapshot, "Zoom");
  if (
    data.cik !== "0001585521" ||
    data.filings.length !== periods.length ||
    data.unit !== "USD" ||
    data.scale !== 1000 ||
    data.scope !== "consolidated" ||
    data.basis !== "US GAAP" ||
    data.cutoff !== "2026-11-24"
  )
    throw new Error("Invalid Zoom reporting basis or cutoff");
  const b = new Book();
  b.input("sign", -100, {
    label: "Expense sign",
    unit: "%",
    detail: "Show a tax expense as a deduction.",
  });
  for (const [i, f] of data.filings.entries()) {
    const period = periods[i],
      p = `${period}.`,
      prev = `${periods[i - 1]}.`,
      y = `${p}ytd.`;
    const month = period.slice(5),
      annual = month === "01",
      first = month === "04";
    const end = period + (month === "04" ? "-30" : "-31");
    const span = annual
      ? "Year ended January 31"
      : first
        ? "Three months"
        : month === "07"
          ? "Six months"
          : "Nine months";
    if (
      f.end !== end ||
      f.filed > data.cutoff ||
      f.filed < f.end ||
      f.form !== (annual ? "10-K" : "10-Q") ||
      data.filings.slice(0, i).some((other) => other.accession === f.accession) ||
      f.url !==
        `https://www.sec.gov/Archives/edgar/data/1585521/${f.accession.replaceAll("-", "")}/zm-${end.replaceAll("-", "")}.htm`
    )
      throw new Error(`${period} invalid filing`);
    function report(id: string, key: string, v: number, table: string) {
      if (!Number.isSafeInteger(v)) throw new Error(`${id} unavailable`);
      return b.input(id, v * 1000, {
        label: lines[key] ?? key,
        detail: `${table} · ${v.toLocaleString("en-US")} USD thousands`,
        filing: i,
      });
    }
    for (const [k, v] of Object.entries(f.bs))
      report(
        p + k,
        k,
        v,
        k === "restricted"
          ? "Cash flows · restricted cash in other assets"
          : "Balance sheet · period end",
      );
    for (const [k, v] of Object.entries(f.ytd)) report(y + k, k, v, `Operations · ${span}`);
    for (const [k, v] of Object.entries(f.cf)) report(y + k, k, v, `Cash flows · ${span}`);
    for (const [key, rows] of [
      ["noncash", f.adj],
      ["working", f.working],
    ] as const) {
      const inputs = Object.entries(rows).map(([k, v]) =>
        report(`${y + key}.${k}`, k, v, `Cash flows · ${span}`),
      );
      b.calc(y + key, `${lines[key]} · ${span}`, "sum", ...inputs);
    }
    report(`${p}closing`, "closing", f.closing, "Cash flows · end of period");
    report(`${y}opening`, "opening", f.opening, "Cash flows · fiscal year opening");
    if (!i) continue; // The October 2024 filing supplies the prior nine months for fiscal Q4.
    const flow = (k: string) => {
      if (first) b.calc(p + k, lines[k], "copy", y + k);
      else
        b.calc(
          p + k,
          {
            label: lines[k],
            detail: annual
              ? "Fiscal year less the first nine months."
              : "Fiscal year to date less the previous cumulative period.",
          },
          "subtract",
          y + k,
          `${prev}ytd.${k}`,
        );
    };
    for (const k of Object.keys(f.ytd)) {
      if (annual) flow(k);
      else report(p + k, k, Reflect.get(f.pl ?? {}, k), "Operations · three months");
    }
    for (const k of [...cashFlow, "noncash", "working"]) flow(k);
    b.calc(`${p}opening`, lines.opening, "copy", `${prev}closing`);
    const sum = (k: string, ...keys: string[]) =>
      b.calc(p + k, lines[k], "sum", ...keys.map((key) => p + key));
    sum("investments", "securities", "strategic");
    sum("deferred", "deferredCurrent", "deferredLong");
    sum("total", "liabilities", "equity");
    sum("nonop", "gain", "interest");
    b.calc(`${p}tax`, lines.tax, "percent", `${p}taxExpense`, "sign");
    b.calc(
      `${p}otherAssets`,
      {
        label: lines.otherAssets,
        detail:
          "Includes deferred acquisition costs, goodwill, prepaids, restricted cash, lease assets and other reported assets.",
      },
      "subtract",
      `${p}assets`,
      b.calc(
        `${p}identified`,
        "Cash, investments, receivables and equipment",
        "sum",
        `${p}cash`,
        `${p}investments`,
        `${p}ar`,
        `${p}ppe`,
      ),
    );
    b.calc(
      `${p}otherLiab`,
      {
        label: lines.otherLiab,
        detail:
          "Accruals and remaining liabilities. Zoom does not separately present debt on this balance sheet.",
      },
      "subtract",
      `${p}liabilities`,
      b.calc(
        `${p}shownLiab`,
        "Payables, deferred revenue and noncurrent lease liabilities",
        "sum",
        `${p}ap`,
        `${p}deferred`,
        `${p}leaseLong`,
      ),
    );
  }
  for (const [k, value] of Object.entries(data.metrics)) {
    if (!Number.isFinite(value) || value < 0 || value > 100)
      throw new Error(`2026-10 ${k} invalid`);
    b.input(`${lastActual}.${k}`, value, {
      label: lines[k],
      unit: "%",
      filing: 8,
      detail: `MD&A · ${k === "priorEnterpriseShare" ? "three months ended October 2025" : "three months ended October 2026"}`,
    });
  }
  const graph = new Graph(b.inputs, b.rules);
  const read = (k: string) => graph.value(k);
  for (const [i, q] of periods.entries()) {
    reconcile(read, q, "closing", `${q}.cash`, `${q}.restricted`);
    reconcile(read, q, "assets", `${q}.liabilities`, `${q}.equity`);
    reconcile(
      read,
      q,
      "closing",
      ...["opening", "ocf", "icf", "fin", "fx"].map((k) => `${q}.ytd.${k}`),
    );
    reconcile(read, q, "ytd.ocf", `${q}.ytd.net`, `${q}.ytd.noncash`, `${q}.ytd.working`);
    if (!i) continue;
    statements(read, q, false);
    const previous = periods[i - 1];
    if (q.endsWith("-04")) reconcile(read, q, "opening", `${q}.ytd.opening`);
    else reconcile(read, q, "ytd.opening", `${previous}.ytd.opening`);
    for (const k of [...Object.keys(data.filings[i].ytd), ...cashFlow, "noncash", "working"]) {
      reconcile(
        read,
        q,
        `ytd.${k}`,
        `${q}.${k}`,
        ...(q.endsWith("-04") ? [] : [`${previous}.ytd.${k}`]),
      );
    }
  }
  return b;
}
