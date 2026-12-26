import test from "node:test";
import assert from "node:assert/strict";
import { Graph } from "../src/engine.ts";
import { historyBook } from "../src/hubspot/history.ts";
import { billingExample } from "../src/hubspot/subscriptions.ts";
import { actuals, forecast, snapshot } from "../src/hubspot/history.ts";
import { defaults, HubForecast } from "../src/hubspot/model.ts";

test("Q4 2025 discrete flows, stock values and restricted cash agree with filed controls", () => {
  const { inputs, rules } = historyBook();
  const model = new Graph(inputs, rules);
  for (const [k, v] of Object.entries({
    revenue: 846746,
    operating: 48242,
    net: 54426,
    ocf: 247430,
    icf: 30402,
    fin: -9466,
    fx: -476,
    opening: 617055,
    closing: 884945,
    cash: 882242,
    restricted: 2703,
    assets: 3854151,
    liabilities: 1787907,
    equity: 2066244,
  })) {
    assert.equal(model.value(`2025Q4.${k}`).toString(), String(v * 1000), k);
  }
});

test("billing timing changes both cash and deferred revenue, never service income", () => {
  const monthly = billingExample(0),
    upfront = billingExample(100);
  for (const [q, statements] of [monthly, upfront].entries()) {
    const march = statements[0],
      dec = statements[3];
    assert.deepEqual(march, {
      earned: 300,
      net: 300,
      cash: q ? 1200 : 300,
      collections: q ? 1200 : 300,
      ar: 0,
      deferred: q ? 900 : 0,
      equity: 300,
    });
    assert.deepEqual(dec, {
      earned: 1200,
      net: 1200,
      cash: 1200,
      collections: 1200,
      ar: 0,
      deferred: 0,
      equity: 1200,
    });
    for (const row of statements) assert.equal(row.cash + row.ar, row.equity + row.deferred);
  }
});

test("model check rejects a mathematically valid edit before committing", () => {
  const g = new Graph({ n: "5" }, { x: { op: "copy", refs: ["n"] } }, (read) => {
    if (read("x").gt(6)) throw new Error("balance failure");
  });
  assert.throws(() => g.update({ n: "8" }), /balance failure/);
  assert.ok(g.value("n").eq(5) && g.value("x").eq(5));
});

test("FY 2025 matches independent annual, year-end and cash bridge controls", () => {
  const g = new HubForecast();
  for (const [k, v] of Object.entries({
    revenue: 3131266,
    operating: 7379,
    net: 45911,
    ocf: 760717,
    icf: 491773,
    fin: -910009,
    fx: 25744,
  })) {
    const total = actuals
      .filter((q) => q.startsWith("2025"))
      .map((q) => g.value(`${q}.${k}`))
      .reduce((sum, v) => sum.plus(v));
    assert.ok(total.eq(v * 1000), k);
  }
  assert.ok(g.value("2025Q1.opening").eq(516720000));
  assert.ok(g.value("2024Q1.opening").eq(392040000));
  assert.ok(g.value("2025Q3.revenue").eq(809517000));
  assert.ok(g.value("2025Q3.discrete.revenue").eq(809518000));
  assert.ok(g.value("2024Q3.discrete.sub").minus(g.value("2024Q3.sub")).eq(56000));
  assert.equal(g.rule("2024Q1.net"), undefined);
  assert.equal(g.rule("2024Q4.cash"), undefined);
  assert.deepEqual(g.rule("2024Q4.net")?.refs, ["2024Q4.ytd.net", "2024Q3.ytd.net"]);
  for (const [id, n] of Object.entries(g.notes)) {
    assert.ok(n.label, id);
    assert.ok(g.rule(id) || n.filing !== undefined || n.detail, `No provenance for ${id}`);
  }
});

test("rejects missing, changed, duplicate or out-of-period snapshots", () => {
  const missing = structuredClone(snapshot);
  Reflect.deleteProperty(missing.filings[2].bs, "cash");
  assert.throws(() => historyBook(missing), /2024Q3.bs.cash/);
  const changed = structuredClone(snapshot);
  changed.filings[7].cf.ocf++;
  assert.throws(() => historyBook(changed), /2025Q4.cf.ocf/);
  const duplicate = structuredClone(snapshot);
  duplicate.filings[1] = duplicate.filings[0];
  assert.throws(() => historyBook(duplicate), /2024Q2.accession/);
  const late = structuredClone(snapshot);
  late.filings[6].filed = "2026-11-05";
  assert.throws(() => historyBook(late), /2025Q3.filed/);
});

test("incremental results match a fresh graph for every cell and preserve base and history", () => {
  const g = new HubForecast();
  const original = Object.fromEntries(
    Object.keys(g.notes).map((id) => [id, g.value(id).toFixed()]),
  );
  for (const delta of [
    { churn: "0" },
    { churn: "100", newCustomers: "0" },
    { churn: "100" },
    { priceChange: "-12.25" },
    { delivery: "14" },
    { spend: "-17" },
    { newCustomers: "8309" },
    { mix: "0" },
    { mix: "100" },
    { churn: "12.55", priceChange: "8.9", delivery: "-2", spend: "5", effective: "2027Q3" },
    { delivery: "100", spend: "100", priceChange: "-99", churn: "100", newCustomers: "0" },
    { newCustomers: "100000", priceChange: "100", churn: "0", mix: "100" },
    {},
  ]) {
    const s = { ...defaults, ...delta };
    g.update(s);
    const fresh = new HubForecast(s);
    assert.ok(g.recalculated < fresh.recalculated);
    for (const id of Object.keys(original)) {
      assert.ok(g.value(id).eq(fresh.value(id)), id);
      assert.ok(g.value(id, true).eq(original[id]), `base ${id}`);
      if (
        !id.startsWith("2027") ||
        !Object.keys(delta).length ||
        (s.effective === "2027Q3" && /^2027(Q[12]|-0[1-6])\./.test(id))
      )
        assert.ok(g.value(id).eq(original[id]), id);
    }
    if (s.churn === "100" && s.newCustomers === "0")
      assert.ok(g.value("2027Q4.customers").isZero());
  }
});

test("billing only moves cash and operating balances while price, churn and costs change profit", () => {
  const g = new HubForecast();
  g.update({ ...defaults, mix: "100" });
  for (const q of forecast) {
    for (const k of ["revenue", "operating", "net", "equity"])
      assert.ok(g.value(`${q}.${k}`).eq(g.value(`${q}.${k}`, true)));
    for (const k of ["cash", "deferred"])
      assert.ok(g.value(`${q}.${k}`).gt(g.value(`${q}.${k}`, true)));
  }
  for (const change of [
    { priceChange: "-5" },
    { delivery: "15" },
    { spend: "4" },
    { churn: "20" },
  ]) {
    g.update({ ...defaults, ...change });
    for (const k of ["operating", "cash"])
      assert.ok(g.value(`2027Q4.${k}`).lt(g.value(`2027Q4.${k}`, true)));
  }
});

test("bad edits do not replace the last valid scenario", () => {
  const g = new HubForecast({ ...defaults, churn: "15" });
  const saved = g.value("2027Q4.cash");
  for (const bad of [
    { effective: "2026Q4" },
    { churn: "101" },
    { newCustomers: "1.2" },
    { mix: "-1" },
    { priceChange: "-100" },
    { spend: "NaN" },
    { delivery: "" },
    { churn: "3.001" },
    { mix: "1e1" },
  ]) {
    assert.throws(() => g.update({ ...defaults, ...bad }));
    assert.ok(g.value("2027Q4.cash").eq(saved));
    assert.ok(g.value("2027Q1.churn").eq(15));
  }
});

test("latest eight actuals use filed quarterly results, excluding the Q4 estimate", () => {
  const g = new HubForecast();
  assert.deepEqual(actuals, [
    "2024Q4",
    "2025Q1",
    "2025Q2",
    "2025Q3",
    "2025Q4",
    "2026Q1",
    "2026Q2",
    "2026Q3",
  ]);
  assert.deepEqual(forecast, ["2027Q1", "2027Q2", "2027Q3", "2027Q4"]);
  for (const [period, controls] of Object.entries({
    "2026Q1": {
      revenue: 880995,
      operating: 27943,
      net: 32554,
      ocf: 198825,
      assets: 3829258,
      closing: 946640,
    },
    "2026Q2": {
      revenue: 911740,
      operating: 43319,
      net: 43338,
      ocf: 222755,
      assets: 3504395,
      closing: 961017,
    },
    "2026Q3": {
      revenue: 947565,
      "derived.revenue": 947566,
      operating: 71892,
      net: 82971,
      ocf: 238027,
      icf: 147414,
      fin: -222318,
      fx: -95,
      opening: 961017,
      closing: 1124045,
      cash: 1121342,
      restricted: 2703,
      assets: 3480464,
      liabilities: 1852877,
      equity: 1627587,
      "ytd.revenue": 2740301,
      "ytd.ocf": 659607,
      "ytd.net": 158863,
    },
    ttm: { cost: 608954, revenue: 3587047, purchases: -64545, da: 169382, sbc: 503746 },
  })) {
    for (const [k, v] of Object.entries(controls))
      assert.ok(g.value(`${period}.${k}`).eq(v * 1000), `${period}.${k}`);
  }
  assert.equal(g.notes["2026Q3.revenue"].filing, 10);
  assert.ok(g.value("2026Q3.customers").eq(311704));
  assert.ok(g.value("2026Q3.annualRate").eq(12038));
  assert.ok(g.value("2026Q4.opening").eq(1124045000));
  assert.ok(g.value("2027Q1.opening").eq(g.value("2026Q4.closing")));
  assert.ok(g.value("2026.revenue").minus(g.value("2026Q4.revenue")).eq(2740301000));
});

test("Q4 estimate rolls through year-end once, then each October contract expires at renewal", () => {
  const g = new HubForecast();
  assert.ok(g.value("2027-10.eligible").eq(g.value("2026-10.joined")));
  assert.ok(g.rule("2027-09.sub")?.refs.includes("2026-10.cohort"));
  assert.ok(!g.rule("2027-10.sub")?.refs.includes("2026-10.cohort"));
  assert.ok(!g.rule("2027-10.earned")?.refs.includes("2026-10.prepaid"));
  const prior = g.value("2026Q4.cash");
  g.update({ ...defaults, effective: "2027Q4", priceChange: "5", mix: "100" });
  assert.ok(g.value("2026Q4.cash").eq(prior));
  assert.ok(g.value("2027Q3.revenue").eq(g.value("2027Q3.revenue", true)));
  assert.ok(g.value("2027.revenue").gt(g.value("2027.revenue", true)));
});
