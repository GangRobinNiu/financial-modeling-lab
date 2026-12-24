import type { Decimal } from "decimal.js";
import { Graph, type Rules } from "./engine.ts";

export const drivers = {
  start: "Starting customers",
  price: "Subscription price",
  adds: "Monthly new customers",
  churn: "Monthly churn",
  fixed: "Monthly fixed expenses",
  cost: "Variable cost",
};
export type Driver = keyof typeof drivers;
export type Inputs = Record<Driver, string>;
export const keys = Object.keys(drivers) as Driver[];
export const base = Object.freeze({
  start: "1000",
  price: "100",
  adds: "50",
  churn: "2",
  fixed: "60000",
  cost: "20",
});
export const presets = {
  Base: base,
  Optimistic: Object.freeze({ ...base, churn: "1", adds: "70" }),
  Downside: Object.freeze({ ...base, churn: "4", adds: "30" }),
};
export type Scenario = keyof typeof presets;
export const rows = {
  beginning: "Beginning customers",
  new: "New customers",
  lost: "Churned customers",
  ending: "Ending customers",
  revenue: "Revenue",
  variable: "Variable cost",
  gross: "Gross profit",
  expenses: "Operating expenses",
  profit: "Operating profit",
};
export type Row = keyof typeof rows;
export function isMoney(id: string) {
  return /^(revenue|variable|gross|expenses|profit)/.test(id);
}
export const periods = Array.from({ length: 12 }, (_, i) => i);
export function unit(key: Driver) {
  return key === "start" || key === "adds"
    ? "count"
    : key === "cost" || key === "churn"
      ? "percent"
      : "money";
}
export function errorFor(key: Driver, raw: string) {
  const type = unit(key);
  if (typeof raw !== "string" || !raw.length) return "Enter a value.";
  if (type === "count" && !/^\d+$/.test(raw)) return "Enter a nonnegative whole number.";
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return "Use a nonnegative number with up to 2 decimals.";
  const limit = type === "percent" ? 100 : 1_000_000;
  if (raw.length > 12 || Number(raw) > limit) return `Enter 0 to ${limit.toLocaleString("en-US")}.`;
  return "";
}
function validate(inputs: Inputs) {
  for (const key of keys) {
    const error = errorFor(key, inputs[key]);
    if (error) throw new Error(`${drivers[key]} • ${error}`);
  }
}

export function plan(inputs: Inputs = base, prefix = "") {
  validate(inputs);
  const initial = Object.fromEntries(keys.map((k) => [prefix + k, inputs[k]]));
  const rules: Rules = {};
  const add = (id: string, op: Rules[string]["op"], ...refs: string[]) => {
    rules[prefix + id] = { op, refs: refs.map((ref) => prefix + ref) };
  };
  for (const i of periods) {
    add(`beginning${i}`, "copy", i === 0 ? "start" : `ending${i - 1}`);
    add(`new${i}`, "copy", "adds");
    add(`lost${i}`, "percent", `beginning${i}`, "churn");
    add(`ending${i}`, "roll", `beginning${i}`, `new${i}`, `lost${i}`);
    add(`revenue${i}`, "multiply", `ending${i}`, "price");
    add(`variable${i}`, "percent", `revenue${i}`, "cost");
    add(`gross${i}`, "subtract", `revenue${i}`, `variable${i}`);
    add(`expenses${i}`, "copy", "fixed");
    add(`profit${i}`, "subtract", `gross${i}`, `expenses${i}`);
  }
  add("annual", "sum", ...periods.map((i) => `revenue${i}`));
  add("income", "sum", ...periods.map((i) => `profit${i}`));
  return { initial, rules };
}

export class Forecast {
  private readonly graph: Graph;
  constructor(inputs: Inputs = base) {
    const { initial, rules } = plan(inputs);
    this.graph = new Graph(initial, rules);
  }
  set(inputs: Inputs) {
    validate(inputs);
    this.graph.update(Object.fromEntries(keys.map((k) => [k, inputs[k]])));
  }
  get recalculated() {
    return this.graph.recalculated;
  }
  get size() {
    return this.graph.size;
  }
  value(id: string) {
    return this.graph.value(id);
  }
  rule(id: string) {
    return this.graph.rule(id);
  }
  summary(): (Decimal | null)[] {
    const revenue = this.value("annual"),
      profit = this.value("income");
    return [
      revenue,
      profit,
      revenue.isZero() ? null : profit.times(100).div(revenue),
      this.value("revenue11"),
    ];
  }
}
