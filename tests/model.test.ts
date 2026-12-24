import { test } from "node:test";
import assert from "node:assert/strict";
import { Graph } from "../src/engine.ts";
import { base, Forecast, periods, presets, rows } from "../src/model.ts";
import { additional, original, reference } from "./reference.ts";

test("decimal arithmetic, out-of-order references and repeated operands", () => {
  const graph = new Graph(
    { a: "0.1", b: "0.2" },
    {
      half: { op: "divide", refs: ["total", "twice"] },
      twice: { op: "sum", refs: ["total", "total"] },
      total: { op: "sum", refs: ["a", "b"] },
    },
  );
  assert.equal(graph.value("total").toString(), "0.3");
  assert.equal(graph.value("half").toString(), "0.5");
});
test("missing references, cycles and bad arity fail during construction", () => {
  assert.throws(() => new Graph({}, { a: { op: "copy", refs: ["x"] } }), /Missing reference x/);
  assert.throws(
    () => new Graph({}, { a: { op: "copy", refs: ["b"] }, b: { op: "copy", refs: ["a"] } }),
    /Circular/,
  );
  assert.throws(() => new Graph({}, { a: { op: "sum", refs: [] } }), /Invalid formula/);
});
test("division by zero leaves all previous inputs and outputs intact", () => {
  const graph = new Graph({ n: "2", d: "1" }, { r: { op: "divide", refs: ["n", "d"] } });
  assert.throws(() => graph.update({ n: "3", d: "0" }), /Division by zero/);
  assert.equal(graph.value("n").toString(), "2");
  assert.equal(graph.value("r").toString(), "2");
  graph.update({ d: "2" });
  assert.equal(graph.value("r").toString(), "1");
});
test("January customer balances, revenue and profit match the base case", () => {
  const m = new Forecast();
  assert.deepEqual(
    Object.keys(rows).map((k) => m.value(`${k}0`).toString()),
    ["1000", "50", "20", "1030", "103000", "20600", "82400", "60000", "22400"],
  );
});
for (const [index, f] of [original, ...additional].entries()) {
  test(`independent exact 12-month fixture ${index}`, () => {
    const hundredths = (n: bigint) => String(Number(n) / 100);
    const preset = index === 2 ? presets.Optimistic : index === 3 ? presets.Downside : null;
    const m =
      index === 0
        ? new Forecast()
        : new Forecast(
            preset ?? {
              start: String(f.start),
              adds: String(f.adds),
              price: hundredths(f.priceCents),
              fixed: hundredths(f.fixedCents),
              churn: hundredths(f.churnBP),
              cost: hundredths(f.costBP),
            },
          );
    const { expected, marginBP } = reference(f);
    for (const [id, v] of Object.entries(expected)) assert.ok(m.value(id).eq(v), id);
    assert.equal(m.summary()[2]?.times(100).toFixed(0) ?? null, marginBP?.toString() ?? null);
    assert.ok(m.summary()[3]?.eq(expected.revenue11));
    for (const i of periods) {
      assert.ok(m.value(`gross${i}`).eq(m.value(`revenue${i}`).minus(m.value(`variable${i}`))));
      assert.ok(m.value(`profit${i}`).eq(m.value(`gross${i}`).minus(m.value(`expenses${i}`))));
      if (i) assert.ok(m.value(`beginning${i}`).eq(m.value(`ending${i - 1}`)));
    }
  });
}
test("reject malformed, excessive and negative inputs atomically", () => {
  const m = new Forecast();
  for (const bad of [
    { churn: "100.01" },
    { cost: "-1" },
    { price: "0.123" },
    { fixed: "1e4" },
    { adds: "1.5" },
    { start: "1000001" },
    { churn: "" },
    { price: "NaN" },
  ]) {
    assert.throws(() => m.set({ ...base, ...bad }));
    assert.ok(m.value("revenue0").eq(103000));
  }
});
test("repeated edits, isolated scenarios and reset", () => {
  const m = new Forecast(),
    other = new Forecast(presets.Optimistic);
  const snapshot = (x: Forecast) =>
    Object.keys(reference(original).expected).map((k) => x.value(k).toString());
  const before = snapshot(m),
    isolated = snapshot(other);
  for (let i = 0; i < 5; i++) {
    m.set({ ...base, churn: "4" });
    assert.ok(m.value("profit0").eq(20800));
    assert.deepEqual(snapshot(other), isolated);
    m.set(base);
    assert.deepEqual(snapshot(m), before);
  }
});
test("half cents are retained until display and zero revenue has no margin", () => {
  const m = new Forecast({ ...base, start: "1", adds: "0", price: "0.01", cost: "50", churn: "0" });
  assert.equal(m.value("gross0").toString(), "0.005");
  assert.equal(m.value("gross0").toFixed(2), "0.01");
  m.set({ ...base, price: "0" });
  assert.equal(m.summary()[2], null);
});

test("dirty closures match a full rebuild for every driver and combined edits", () => {
  for (const [k, count] of Object.entries({
    start: 86,
    price: 50,
    adds: 96,
    churn: 85,
    fixed: 25,
    cost: 37,
  })) {
    const m = new Forecast(),
      change = { ...base, [k]: "4" };
    m.set(change);
    assert.equal(m.recalculated, count, k);
    for (const inputs of [
      change,
      presets.Downside,
      { ...base, price: "12.97", fixed: "816.11", churn: "3.17" },
      base,
    ]) {
      m.set(inputs);
      const full = new Forecast(inputs);
      for (const id of Object.keys(reference(original).expected))
        assert.ok(m.value(id).eq(full.value(id)), id);
      m.set(inputs);
      assert.equal(m.recalculated, 0);
    }
  }
});
