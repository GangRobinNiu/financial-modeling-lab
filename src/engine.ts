import { Decimal } from "decimal.js";

const Amount = Decimal.clone({ precision: 96, rounding: Decimal.ROUND_HALF_UP });
type Values = Record<string, Decimal>;
const arity = {
  copy: 1,
  sum: 0,
  subtract: 2,
  multiply: 2,
  divide: 2,
  percent: 2,
  roll: 3,
  positive: 1,
};
export type ReadCell = (id: string) => Decimal;
export type Check = (read: ReadCell) => void;
export type Formula = { op: keyof typeof arity; refs: readonly string[] };
export type Rules = Record<string, Formula>;

function evaluate(id: string, rule: Formula, read: (ref: string) => Decimal) {
  const args = rule.refs.map(read);
  const [a, b, c] = args;
  switch (rule.op) {
    case "positive":
      return a.isPositive() ? a : new Amount(0);
    case "copy":
      return a;
    case "sum":
      return args.reduce((acc, n) => acc.plus(n));
    case "subtract":
      return a.minus(b);
    case "multiply":
      return a.times(b);
    case "percent":
      return a.times(b).div(100);
    case "roll":
      return a.plus(b).minus(c);
    case "divide":
      if (b.isZero()) throw new Error(`Division by zero in ${id}`);
      return a.div(b);
  }
}

export class Graph {
  private readonly inputs: Values = Object.create(null);
  private readonly cells: Values = Object.create(null);
  private readonly rules = new Map<string, Formula>();
  private readonly order: string[] = [];
  private readonly children = new Map<string, string[]>();
  private readonly rank = new Map<string, number>();
  recalculated = 0;

  private readonly check?: Check;
  constructor(inputs: Record<string, string>, rules: Rules, check?: Check) {
    this.check = check;
    for (const [id, raw] of Object.entries(inputs)) this.inputs[id] = this.parse(id, raw);
    for (const [id, { op, refs }] of Object.entries(rules)) {
      if (id in this.inputs) throw new Error(`Duplicate cell ${id}`);
      if (!Object.hasOwn(arity, op) || !refs.length || (arity[op] && arity[op] !== refs.length))
        throw new Error(`Invalid formula in ${id}`);
      this.rules.set(id, Object.freeze({ op, refs: Object.freeze([...refs]) }));
    }
    const pending = new Map<string, number>();
    const children = this.children;
    for (const [id, rule] of this.rules) {
      let degree = 0;
      for (const ref of rule.refs) {
        const list = children.get(ref) ?? [];
        list.push(id);
        children.set(ref, list);
        if (ref in this.inputs) continue;
        if (!this.rules.has(ref)) throw new Error(`Missing reference ${ref} in ${id}`);
        degree++;
      }
      pending.set(id, degree);
      if (!degree) this.order.push(id);
    }
    // Kahn's queue doubles as the final order. A node enters once its last parent is ready.
    for (const id of this.order) {
      this.rank.set(id, this.rank.size);
      for (const next of children.get(id) ?? []) {
        const left = Number(pending.get(next)) - 1;
        pending.set(next, left);
        if (!left) this.order.push(next);
      }
    }
    if (this.order.length !== this.rules.size) {
      const blocked = [...pending].filter(([, n]) => n).map(([id]) => id);
      throw new Error(`Circular dependency blocks ${blocked.slice(0, 5).join(", ")}`);
    }
    this.full();
  }

  private parse(id: string, raw: string) {
    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) throw new Error(`Invalid number for ${id}`);
    return new Amount(raw);
  }

  value(id: string): Decimal {
    const result = this.cells[id] ?? this.inputs[id];
    if (!result) throw new Error(`Unknown cell ${id}`);
    return result;
  }
  rule(id: string) {
    return this.rules.get(id);
  }
  get size() {
    return this.order.length;
  }
  full() {
    this.calculate(Object.create(null), this.order);
  }

  update(changes: Record<string, string>) {
    const changed: Values = Object.create(null);
    for (const [id, raw] of Object.entries(changes)) {
      if (!(id in this.inputs)) throw new Error(`Unknown assumption ${id}`);
      const value = this.parse(id, raw);
      if (!value.eq(this.inputs[id])) changed[id] = value;
    }
    const dirty = new Set<string>();
    const queue = Object.keys(changed);
    for (const id of queue) {
      for (const child of this.children.get(id) ?? []) {
        if (dirty.has(child)) continue;
        dirty.add(child);
        queue.push(child);
      }
    }
    const affected = [...dirty].sort((a, b) => Number(this.rank.get(a)) - Number(this.rank.get(b)));
    this.calculate(changed, affected);
  }

  private calculate(changed: Values, order: string[]) {
    // A failing operation must leave both the old inputs and their dependents intact.
    const staged: Values = Object.create(null);
    const read = (id: string) => staged[id] ?? changed[id] ?? this.value(id);
    for (const id of order) {
      const rule = this.rules.get(id);
      if (!rule) throw new Error(`Missing formula ${id}`);
      const result = evaluate(id, rule, read);
      if (!result.isFinite()) throw new Error(`Non-finite result in ${id}`);
      staged[id] = result;
    }
    this.check?.(read);
    Object.assign(this.inputs, changed);
    Object.assign(this.cells, staged);
    this.recalculated = order.length;
  }
}
