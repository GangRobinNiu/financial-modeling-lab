import assert from "node:assert/strict";
import test from "node:test";
import { importEdgar, normalize, tags } from "../scripts/hubspot-import.ts";
import { snapshot } from "../src/hubspot/history.ts";

// Local API fixtures built from the independent manual mapping. No network in tests.
function fixtures() {
  const { filings, cik } = snapshot;
  const recent = {
    accessionNumber: filings.map((f) => f.accession),
    form: filings.map((f) => f.form),
    filingDate: filings.map((f) => f.filed),
    reportDate: filings.map((f) => f.end),
    primaryDocument: filings.map((f) => f.url.split("/").at(-1) ?? ""),
  };
  const facts: Parameters<typeof importEdgar>[1] = { cik: Number(cik), facts: { "us-gaap": {} } };
  for (const [i, f] of filings.entries()) {
    for (const group of ["bs", "pl", "ytd", "cf"] as const) {
      const values = f[group];
      if (!values) continue;
      const start =
        group === "bs"
          ? undefined
          : `${f.end.slice(0, 4)}-${group === "pl" ? ["01", "04", "07"][i % 4] : "01"}-01`;
      for (const [key, tag] of Object.entries(tags[group === "pl" ? "ytd" : group])) {
        facts.facts["us-gaap"][tag] ??= { units: { USD: [] } };
        const series = facts.facts["us-gaap"][tag];
        series.units.USD?.push({
          accn: f.accession,
          filed: f.filed,
          form: f.form,
          end: f.end,
          start,
          val: Reflect.get(values, key) * 1000,
        });
      }
    }
  }
  return { submissions: { cik, filings: { recent } }, facts };
}

test("matches instant, cumulative and discrete facts by accession and ignores post-cutoff amendments", () => {
  const { submissions, facts } = fixtures();
  const recent = submissions.filings.recent;
  recent.accessionNumber.push("future");
  recent.filingDate.push("2026-11-05");
  recent.reportDate.push(snapshot.filings[7].end);
  recent.form.push("10-K/A");
  const rows = facts.facts["us-gaap"].Assets.units.USD;
  assert.ok(rows);
  rows.push({ ...rows[0], accn: "future", filed: "2026-11-05", val: 0 });
  assert.deepEqual(importEdgar(submissions, facts), snapshot);
  recent.filingDate[snapshot.filings.length] = snapshot.cutoff;
  assert.throws(() => importEdgar(submissions, facts), /amendments/);
});

test("conflicts, missing USD or wrong amounts block refresh", () => {
  const { submissions, facts } = fixtures();
  const rows = facts.facts["us-gaap"].Assets.units.USD;
  assert.ok(rows);
  rows.push({ ...rows[0], val: 1000 });
  assert.throws(() => importEdgar(submissions, facts), /2024-03-31 Assets instant conflicting/);
  rows.pop();
  rows[0].val += 1000;
  assert.throws(() => importEdgar(submissions, facts), /2024-03-31 bs.assets/);
  rows.shift();
  assert.throws(() => importEdgar(submissions, facts), /2024-03-31 Assets instant unavailable/);
});

test("review export includes source accessions, unrounded USD and quarter formulas", () => {
  const { cells, csv } = normalize(snapshot);
  assert.match(csv, /828980000/);
  assert.match(csv, /^Line \(USD\),2024Q4,2025Q1,2025Q2,2025Q3,2025Q4,2026Q1,2026Q2,2026Q3\r/);
  assert.match(csv, /947565000/);
  assert.deepEqual(cells.find((c) => c.id === "2025Q4.revenue")?.formula.refs, [
    "2025Q4.ytd.revenue",
    "2025Q3.ytd.revenue",
  ]);
  assert.equal(cells.find((c) => c.id === "2025Q4.ytd.revenue")?.source, "0001193125-26-046646");
  assert.equal(cells.find((c) => c.id === "2025Q4.ytd.revenue")?.amount, "3131266000");
});
