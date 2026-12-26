import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { Graph } from "../src/engine.ts";
import type { Book } from "../src/hubspot/book.ts";

type Filing = {
  accession: string;
  filed: string;
  form: string;
  url: string;
  end: string;
  bs: object;
  ytd: object;
  cf: object;
  pl?: object;
};
type Snapshot = { version: string; filings: Filing[]; cik: string; cutoff: string; scale: number };
type Fact = { accn: string; form: string; filed: string; start?: string; end: string; val: number };
type Facts = { cik: number; facts: { "us-gaap": Record<string, { units: { USD?: Fact[] } }> } };
type Metadata = {
  cik: string;
  filings: {
    recent: {
      accessionNumber: string[];
      form: string[];
      filingDate: string[];
      reportDate: string[];
      primaryDocument: string[];
    };
  };
};

// These are standard consolidated facts. Company-specific rows stay tied to the original tables.
export const tags = {
  bs: {
    assets: "Assets",
    liabilities: "Liabilities",
    equity: "StockholdersEquity",
    cash: "CashAndCashEquivalentsAtCarryingValue",
  },
  ytd: {
    net: "NetIncomeLoss",
    operating: "OperatingIncomeLoss",
    revenue: "RevenueFromContractWithCustomerExcludingAssessedTax",
  },
  cf: {
    ocf: "NetCashProvidedByUsedInOperatingActivities",
    icf: "NetCashProvidedByUsedInInvestingActivities",
    fin: "NetCashProvidedByUsedInFinancingActivities",
  },
};

export function selectFact(f: Filing, tag: string, rows: Fact[], start?: string, scale = 1000) {
  const matches = rows.filter(
    (r) =>
      r.accn === f.accession &&
      r.filed === f.filed &&
      r.form === f.form &&
      r.end === f.end &&
      r.start === start,
  );
  const values = new Set(matches.map((row) => row.val));
  const name = `${f.end} ${tag} ${start ?? "instant"}`;
  if (values.size !== 1)
    throw new Error(name + (values.size ? " conflicting values" : " unavailable"));
  const value = matches[0].val;
  if (!Number.isSafeInteger(value) || value % scale !== 0)
    throw new Error(`${name} unexpected USD precision`);
  return value / scale;
}

export function importer<T extends Snapshot>(
  company: string,
  snapshot: T,
  fiscalStartMonth: number,
  actuals: string[],
  historyBook: (data: T) => Book,
  quarterlyKeys: string[],
) {
  function importEdgar(submissions: Metadata, facts: Facts) {
    if (submissions.cik !== snapshot.cik || Number(facts.cik) !== Number(snapshot.cik))
      throw new Error("Wrong SEC CIK");
    const rows = submissions.filings.recent;
    const result = structuredClone(snapshot);
    for (const f of result.filings) {
      const indices = rows.accessionNumber
        .map((_, i) => i)
        .filter(
          (i) =>
            rows.reportDate[i] === f.end &&
            rows.filingDate[i] <= snapshot.cutoff &&
            [f.form, `${f.form}/A`].includes(rows.form[i]),
        );
      if (indices.length !== 1)
        throw new Error(`${f.end} missing or additional filing. Review amendments first.`);
      const i = indices[0];
      if (
        rows.accessionNumber[i] !== f.accession ||
        rows.form[i] !== f.form ||
        rows.filingDate[i] !== f.filed ||
        !f.url.endsWith(`/${rows.primaryDocument[i]}`)
      )
        throw new Error(`${f.end} filing metadata mismatch`);
      const year = Number(f.end.slice(0, 4)),
        month = Number(f.end.slice(5, 7));
      const firstMonth = (m: number) =>
        new Date(Date.UTC(year, m - 1, 1)).toISOString().slice(0, 10);
      const fiscalStart = firstMonth(
        month < fiscalStartMonth ? fiscalStartMonth - 12 : fiscalStartMonth,
      );
      for (const group of ["bs", "ytd", "cf", "pl"] as const) {
        const target = f[group];
        if (!target) continue;
        for (const [key, tag] of Object.entries(tags[group === "pl" ? "ytd" : group])) {
          const start =
            group === "bs" ? undefined : group === "pl" ? firstMonth(month - 2) : fiscalStart;
          const values = facts.facts["us-gaap"][tag]?.units.USD ?? [];
          const value = selectFact(f, tag, values, start, snapshot.scale);
          if (Reflect.get(target, key) !== value)
            throw new Error(
              `${f.end} ${group}.${key} (${tag}) differs from the reviewed statement`,
            );
          Reflect.set(target, key, value);
        }
      }
    }
    return result;
  }

  async function download(path: string) {
    const agent = process.env.SEC_USER_AGENT;
    if (!agent || !/@/.test(agent))
      throw new Error(
        "Set SEC_USER_AGENT to your organization and contact email before using --live.",
      );
    for (let attempt = 0; attempt < 3; attempt++) {
      await delay(500 * 2 ** attempt);
      const response = await fetch(`https://data.sec.gov/${path}`, {
        headers: { "User-Agent": agent, Accept: "application/json" },
        signal: AbortSignal.timeout(30000),
      });
      if (response.ok) return response.json();
      if (response.status < 500 || attempt === 2)
        throw new Error(`${path} HTTP ${response.status}. Frozen data unchanged.`);
    }
    throw new Error("SEC request failed");
  }

  async function source() {
    const args = process.argv.slice(2);
    if (!args.length) return { data: snapshot, mode: "original filing tables" };
    if (args.length === 1 && args[0] === "--live") {
      const submissions = await download(`submissions/CIK${snapshot.cik}.json`);
      const facts = await download(`api/xbrl/companyfacts/CIK${snapshot.cik}.json`);
      return { data: importEdgar(submissions, facts), mode: "EDGAR APIs and reviewed tables" };
    }
    if (args.length === 2 && args[0] === "--cache") {
      const read = async (name: string) =>
        JSON.parse(await readFile(join(args[1], `${name}.json`), "utf8"));
      return {
        data: importEdgar(await read("submissions"), await read("companyfacts")),
        mode: "cached EDGAR APIs and reviewed tables",
      };
    }
    throw new Error(`Usage: npm run ${company}:import [-- --live | -- --cache directory]`);
  }

  function normalize(data: T) {
    const { notes, inputs, rules } = historyBook(data);
    const graph = new Graph(inputs, rules);
    const cells = Object.entries(notes).map(([id, n]) => ({
      id,
      ...n,
      amount: graph.value(id).toFixed(),
      unit: n.unit ?? "USD",
      formula: rules[id],
      source: n.filing === undefined ? undefined : data.filings[n.filing].accession,
    }));
    const rows = quarterlyKeys.map((k) => [
      notes[`${actuals[0]}.${k}`].label,
      ...actuals.map((q) => graph.value(`${q}.${k}`).toFixed()),
    ]);
    const quote = (v: string) => (/[,"\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
    const csv = [["Line (USD)", ...actuals], ...rows, []]
      .map((row) => row.map(quote).join(","))
      .join("\r\n");
    return { cells, csv };
  }

  async function run() {
    const { data, mode } = await source();
    const { cells, csv } = normalize(data);
    const dir = join(".local", company, data.version);
    await mkdir(dir, { recursive: true });
    for (const [file, body] of [
      ["quarterly.csv", csv],
      ["review.json", `${JSON.stringify({ mode, data, tags, cells }, null, 2)}\n`],
    ]) {
      const path = join(dir, file),
        temp = `${path}.${process.pid}.tmp`;
      await writeFile(temp, body, { flag: "wx" });
      await rename(temp, path);
    }
    console.log(
      `Validated ${data.version} using ${mode}. ${cells.length} historical cells. Review ${dir} before promoting a new version.`,
    );
  }
  return { importEdgar, normalize, run };
}
