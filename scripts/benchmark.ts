import { cpus, release, totalmem } from "node:os";
import assert from "node:assert/strict";
import { Graph, type Rules } from "../src/engine.ts";
import { base, plan } from "../src/model.ts";

function build(groups: number) {
  const inputs: Record<string, string> = {},
    rules: Rules = {};
  for (let i = 0; i < groups; i++) {
    const block = plan(base, `${i}.`);
    Object.assign(inputs, block.initial);
    Object.assign(rules, block.rules);
  }
  return new Graph(inputs, rules);
}
function elapsed(fn: () => void) {
  const start = performance.now();
  fn();
  return performance.now() - start;
}
function measure(groups: number) {
  global.gc?.();
  const heap = process.memoryUsage().heapUsed;
  const start = performance.now();
  const graph = build(groups);
  const initial = performance.now() - start;
  const cells = graph.recalculated;
  global.gc?.();
  const heapMiB = (process.memoryUsage().heapUsed - heap) / 2 ** 20;
  const edit = elapsed(() => graph.update({ "0.churn": "4" }));
  const dirty = graph.recalculated;
  const result = graph.value("0.income");
  const full = elapsed(() => graph.full());
  assert.equal(graph.recalculated, cells);
  assert.ok(result.eq(graph.value("0.income")));
  const changes = Object.fromEntries(Array.from({ length: groups }, (_, i) => [`${i}.churn`, "3"]));
  const batch = elapsed(() => graph.update(changes));
  assert.equal(graph.recalculated, groups * dirty);
  return { cells, initial, full, edit, dirty, batch, heapMiB };
}
console.log(
  process.version,
  process.platform,
  release(),
  process.arch,
  cpus()[0].model,
  cpus().length,
  "logical CPUs",
  Math.round(totalmem() / 2 ** 30),
  "GiB",
);
if (!global.gc) throw new Error("Use npm run bench to enable garbage collection");
measure(9);
for (const n of [1, 9, 91, 909]) {
  const samples = Array.from({ length: 5 }, () => measure(n));
  const median = (k: keyof (typeof samples)[number]) =>
    samples.map((s) => s[k]).sort((a, b) => a - b)[2];
  console.log(
    Object.fromEntries(
      (Object.keys(samples[0]) as (keyof (typeof samples)[number])[]).map((k) => [
        k,
        Number(median(k).toFixed(3)),
      ]),
    ),
  );
}
