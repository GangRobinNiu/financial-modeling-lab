import assert from "node:assert/strict";
import test from "node:test";
import { ZoomForecast, defaults } from "../src/zoom/model.ts";
import { actuals, forecast, snapshot, zoomHistory } from "../src/zoom/history.ts";
import { normalize, importEdgar } from "../scripts/zoom-import.ts";
import { tags } from "../scripts/filings.ts";

test("Zoom fiscal fourth quarters, latest earnings, cash and balance sheet match the filings", () => {
  const g = new ZoomForecast();
  const anchors = {
    "2025-01": {
      revenue: 1184138,
      operating: 225063,
      net: 367865,
      ocf: 424566,
      opening: 1282858,
      closing: 1361417,
    },
    "2026-01": {
      revenue: 1246992,
      operating: 249892,
      net: 674080,
      ocf: 354521,
      opening: 1227588,
      closing: 1283781,
    },
    "2026-10": {
      revenue: 1290638,
      operating: 317736,
      net: 312405,
      ocf: 587885,
      icf: -184404,
      fin: -429582,
      fx: -1437,
      opening: 948548,
      closing: 921010,
      cash: 899631,
      restricted: 21379,
      assets: 13556184,
      liabilities: 2216190,
      equity: 11339994,
      "ytd.net": 2280527,
      "ytd.ocf": 1604246,
    },
    ttm: { revenue: 5053853, cost: 1129839, sbc: 716882, da: 132793, purchases: -89327 },
  };
  for (const [period, values] of Object.entries(anchors))
    for (const [key, amount] of Object.entries(values)) {
      const id = `${period}.${key}`;
      assert.ok(g.value(id).eq(amount * 1000), `${id} ${g.value(id).toFixed()}`);
    }
  assert.equal(g.notes["2026-10.revenue"].filing, 8);
  assert.deepEqual(g.rule("2026-01.net")?.refs, ["2026-01.ytd.net", "2025-10.ytd.net"]);
  assert.equal(g.value("2026-10.enterpriseShare").toNumber(), 62.4);
  for (const [id, n] of Object.entries(g.notes)) {
    assert.ok(n.label, id);
    assert.ok(g.rule(id) || n.filing !== undefined || n.detail, `Missing provenance ${id}`);
  }
});

test("FY 2027 adds the November–January forecast to the filed nine months, against FY 2026 actuals", () => {
  const g = new ZoomForecast();
  assert.deepEqual(forecast, ["2027Q4", "2028Q1", "2028Q2", "2028Q3", "2028Q4"]);
  assert.equal(defaults.effective, "2027Q4");
  assert.ok(g.value("2027Q4.opening").eq(g.value("2026-10.closing")));
  for (const k of ["sub", "other", "invoices", "collections"]) {
    const monthly = k === "other" ? "online" : k;
    assert.deepEqual(
      g.rule(`2027Q4.${k}`)?.refs,
      ["2026-11", "2026-12", "2027-01"].map((m) => `${m}.${monthly}`),
    );
  }
  assert.ok(g.value("2027-01.online").eq(161759963));
  assert.equal(g.notes["2027Q4.customers"].unit, "Enterprise units");
  assert.ok(g.value("2027Q4.customers").eq("273765.6"));
  assert.ok(g.value("2027Q4.revenue").eq(1301263989));
  assert.ok(g.value("2027.revenue").eq(5108124989));
  assert.ok(g.value("2027Q4.cash").eq("1503047766.98874"));
  assert.ok(g.value("2027Q4.deferred").eq(1234688770));
  assert.ok(g.value("2026.revenue").eq(4868769000));
  assert.deepEqual(g.rule("2027.revenue")?.refs, ["2026-10.ytd.revenue", "2027Q4.revenue"]);
  assert.deepEqual(g.rule("2026.revenue")?.refs, ["2026-01.ytd.revenue"]);
  assert.ok(
    !Object.keys(g.notes).some((id) => /^(2026E|2027Q[123]|2028-(?!01)|2026\.january)/.test(id)),
  );
  // 16%, 14%, and 13% of the opening current deferred balance run off by January 31.
  const opening = g.value("2026-10.deferredCurrent");
  const earned = ["2026-11", "2026-12", "2027-01"].map((m) => g.value(`${m}.legacyEarned`));
  assert.ok(earned.reduce((a, b) => a.plus(b)).eq(opening.times("0.43")));
  for (const m of ["2026-11", "2026-12", "2027-01"]) {
    assert.ok(g.value(`${m}.legacyEarned`).lte(g.value(`${m}.legacy`)));
  }
  assert.ok(g.value("2027-01.remaining").eq(201339));
});

test("Zoom edits cover all three Q4 months and cannot move into filed quarters", () => {
  const g = new ZoomForecast({ ...defaults, priceChange: "5" });
  const delta = (id: string) => g.value(id).minus(g.value(id, true));
  for (const m of ["2026-11", "2026-12", "2027-01"]) {
    assert.ok(delta(`${m}.sub`).gt(0));
    assert.ok(delta(`${m}.online`).gt(0));
  }
  assert.ok(delta("2027.revenue").eq(delta("2027Q4.revenue")));
  assert.ok(delta("2026.revenue").isZero());
  for (const effective of ["2027Q1", "2027Q2", "2027Q3", "2026E", "2028Q5", "2029Q1"]) {
    assert.throws(() => g.update({ ...defaults, effective }));
    assert.ok(delta("2027.revenue").gt(0));
  }
});

test("FY 2028 covers exactly February through January and rolls all three statements forward", () => {
  const g = new ZoomForecast();
  const quarters = ["2028Q1", "2028Q2", "2028Q3", "2028Q4"];
  const months = [
    "2027-02",
    "2027-03",
    "2027-04",
    "2027-05",
    "2027-06",
    "2027-07",
    "2027-08",
    "2027-09",
    "2027-10",
    "2027-11",
    "2027-12",
    "2028-01",
  ];
  const revenue = [1318544289, 1336495689, 1352433789, 1363953579];
  assert.deepEqual(
    g.rule("2028.revenue")?.refs,
    quarters.map((q) => `${q}.revenue`),
  );
  assert.ok(g.value("2028.revenue").eq(5371427346));
  for (const [i, q] of quarters.entries()) {
    const prior = quarters[i - 1] ?? "2027Q4";
    const amount = (k: string) => g.value(`${q}.${k}`);
    for (const k of ["sub", "other", "collections", "invoices"]) {
      assert.deepEqual(
        g.rule(`${q}.${k}`)?.refs,
        months.slice(i * 3, i * 3 + 3).map((m) => `${m}.${k === "other" ? "online" : k}`),
      );
    }
    assert.ok(amount("revenue").eq(revenue[i]));
    assert.ok(amount("opening").eq(g.value(`${prior}.closing`)));
    assert.ok(amount("assets").eq(amount("liabilities").plus(amount("equity"))));
    assert.ok(
      amount("deferred").eq(
        g.value(`${prior}.deferred`).plus(amount("advance")).minus(amount("earned")),
      ),
    );
    assert.ok(amount("closing").eq(amount("opening").plus(amount("ocf")).plus(amount("icf"))));
  }
  const tail = months.map((m) => g.value(`${m}.legacyEarned`)).reduce((a, b) => a.plus(b));
  assert.ok(tail.eq(g.value("2026-10.deferredCurrent").times("0.57")));
  for (const m of months) assert.ok(g.value(`${m}.legacyEarned`).lte(g.value(`${m}.legacy`)));
  assert.ok(g.value("2027-10.remaining").isZero());
  for (const [i, m] of months.slice(-3).entries()) {
    const prior = ["2026-11", "2026-12", "2027-01"][i];
    assert.deepEqual(g.rule(`${m}.eligible`)?.refs, [`${prior}.joined`]);
    assert.ok(!g.rule(`${m}.sub`)?.refs.includes(`${prior}.cohort`));
    assert.ok(!g.rule(`${m}.earned`)?.refs.includes(`${prior}.prepaid`));
  }
});

test("edits starting in FY 2028 affect that quarter and later quarters only", () => {
  const g = new ZoomForecast();
  for (const effective of forecast.slice(1)) {
    g.update({ ...defaults, effective, priceChange: "5" });
    assert.ok(g.value("2027.revenue").eq(5108124989));
    assert.ok(g.value("2028.revenue").gt(g.value("2028.revenue", true)));
    for (const q of forecast) {
      for (const k of ["revenue", "operating", "cash", "ocf", "deferred"]) {
        const id = `${q}.${k}`;
        assert.equal(g.value(id).eq(g.value(id, true)), q < effective, id);
      }
    }
  }
});

test("incremental Zoom calculations match full rebuilds and leave reported periods fixed", () => {
  const g = new ZoomForecast();
  const baseline = Object.fromEntries(Object.keys(g.notes).map((k) => [k, g.value(k)]));
  const scenarios: Record<string, string>[] = [
    { newCustomers: "7000" },
    { churn: "0" },
    { onlineChurn: "4.5" },
    { priceChange: "5" },
    { delivery: "5" },
    { spend: "-12" },
    { mix: "100" },
    { effective: "2028Q1", priceChange: "5", onlineChurn: "3.25", mix: "70" },
    { effective: "2028Q4", churn: "19.75", spend: "-8" },
    {
      priceChange: "-20.25",
      spend: "11",
      onlineChurn: "2.37",
      churn: "6.13",
      delivery: "-5.25",
      effective: "2027Q4",
    },
    { churn: "100", newCustomers: "0", onlineChurn: "100", mix: "100", priceChange: "-99" },
    {},
  ];
  for (const edit of scenarios) {
    const draft = { ...defaults, ...edit };
    g.update(draft);
    const full = new ZoomForecast(draft);
    assert.ok(g.recalculated < full.recalculated);
    for (const [id, v] of Object.entries(baseline)) {
      assert.ok(g.value(id).eq(full.value(id)), id);
      assert.ok(g.value(id, true).eq(v), id);
      if (
        !/^(2027Q4|2027|2026-11|2026-12|2027-\d\d|2028|2028Q[1-4]|2028-01)\./.test(id) ||
        !Object.keys(edit).length ||
        (draft.effective.startsWith("2028") && /^(2027Q4|2027|2026-11|2026-12|2027-01)\./.test(id))
      )
        assert.ok(g.value(id).eq(v), id);
    }
    if (edit.churn === "100") {
      assert.ok(g.value("2027Q4.customers").eq(201339));
      assert.ok(g.value("2028Q4.customers").isZero());
    }
  }
});

test("Zoom online retention, Enterprise renewal and payment timing are distinct", () => {
  const g = new ZoomForecast({ ...defaults, onlineChurn: "4.5" });
  for (const q of forecast) {
    assert.ok(g.value(`${q}.other`).lt(g.value(`${q}.other`, true)));
    assert.ok(g.value(`${q}.sub`).eq(g.value(`${q}.sub`, true)));
  }
  const prev = g.value("2027.revenue");
  for (const [k, v] of Object.entries({
    effective: "2026E",
    onlineChurn: "101",
    churn: "-1",
    newCustomers: "0.1",
    priceChange: "-100",
    mix: "NaN",
  })) {
    assert.throws(() => g.update({ ...defaults, [k]: v }));
    assert.ok(g.value("2027.revenue").eq(prev));
  }
  g.update({ ...defaults, mix: "100" });
  for (const q of forecast) {
    for (const k of ["net", "revenue", "operating"])
      assert.ok(g.value(`${q}.${k}`).eq(g.value(`${q}.${k}`, true)));
    for (const k of ["cash", "deferred"])
      assert.ok(g.value(`${q}.${k}`).gt(g.value(`${q}.${k}`, true)));
  }
});

test("Zoom export contains eight quarter ends and fails closed on changed data", () => {
  const result = normalize(snapshot);
  assert.equal(result.csv.split("\r\n")[0], `Line (USD),${actuals.join(",")}`);
  assert.match(result.csv, /1290638000/);
  const broken = structuredClone(snapshot);
  broken.filings[8].bs.cash++;
  assert.throws(() => zoomHistory(broken), /bs.cash/);
  assert.equal(
    result.cells.find((cell) => cell.id === "2026-10.cash")?.source,
    "0001585521-26-000173",
  );
});

test("SEC refresh recognizes a February fiscal start and rejects calendar-year substitutions", () => {
  const { filings, cik } = snapshot;
  const recent = {
    accessionNumber: filings.map((f) => f.accession),
    form: filings.map((f) => f.form),
    reportDate: filings.map((f) => f.end),
    filingDate: filings.map((f) => f.filed),
    primaryDocument: filings.map((f) => f.url.split("/").at(-1) ?? ""),
  };
  const submissions = { cik, filings: { recent } };
  const facts: Parameters<typeof importEdgar>[1] = { cik: Number(cik), facts: { "us-gaap": {} } };
  for (const [i, f] of filings.entries())
    for (const group of ["bs", "ytd", "pl", "cf"] as const) {
      const table = f[group];
      if (!table) continue;
      const year = 2024 + Math.floor((i + 2) / 4);
      const start =
        group === "bs"
          ? undefined
          : `${year}-${group === "pl" ? ["08", "", "02", "05"][i % 4] : "02"}-01`;
      for (const [key, tag] of Object.entries(tags[group === "pl" ? "ytd" : group])) {
        facts.facts["us-gaap"][tag] ??= { units: { USD: [] } };
        facts.facts["us-gaap"][tag].units.USD?.push({
          accn: f.accession,
          form: f.form,
          filed: f.filed,
          start,
          end: f.end,
          val: Reflect.get(table, key) * 1000,
        });
      }
    }
  assert.deepEqual(importEdgar(submissions, facts), snapshot);
  const net = facts.facts["us-gaap"].NetIncomeLoss.units.USD?.find((r) => r.end === "2026-01-31");
  assert.ok(net);
  net.start = "2026-01-01";
  assert.throws(() => importEdgar(submissions, facts), /2025-02-01 unavailable/);
});
