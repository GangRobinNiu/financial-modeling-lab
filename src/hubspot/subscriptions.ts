import { Graph, type ReadCell } from "../engine.ts";
import { Book } from "./book.ts";
import { forecast, projected, reconcile, lastActual, snapshot } from "./history.ts";

export type Schedule = {
  start: string;
  periods: string[];
  opening: number;
  openingRenewals?: number[];
  runoff: number[];
  fiscalYearEndMonth?: number;
  online?: boolean;
};
const hub: Schedule = {
  start: lastActual,
  periods: projected,
  opening: snapshot.metrics.customers,
  runoff: [16, 15, 14, 12, 11, 9, 8, 6, 5, 3, 1, 0],
};
export function calendar(schedule: Schedule) {
  const endMonth = schedule.fiscalYearEndMonth ?? 12;
  return schedule.periods.flatMap((quarter) => {
    const year = Number(quarter.slice(0, 4));
    // UTC normalizes negative month indexes into the preceding calendar year.
    const first = endMonth - 12 + 3 * (Number(quarter.at(-1)) - 1);
    return [0, 1, 2].map((offset) => ({
      quarter,
      month: new Date(Date.UTC(year, first + offset, 1)).toISOString().slice(0, 7),
    }));
  });
}

// Each cohort starts on the first day of its month. A renewal replaces the expiring cohort after twelve months.
function invoiceSchedule(b: Book, schedule: Schedule, example = false) {
  const upfront: string[] = [],
    service: string[] = [];
  b.input("term", 12, {
    label: "Contract term",
    unit: "months",
    detail: "Every contract provides twelve months of service.",
  });
  b.input("paid", example ? 100 : 80, {
    label: "Collected in invoice month",
    unit: "%",
    detail: "Collect the rest next month, with no write-offs.",
  });
  let ar = example ? "zero" : `${schedule.start}.ar`,
    deferred = example ? "zero" : `${schedule.start}.deferred`;
  for (const [m, { month, quarter }] of calendar(schedule).entries()) {
    const p = `${month}.`,
      q = `${quarter}.`;
    const cohort = example ? (m === 0 ? "contract" : "zero") : `${p}cohort`;
    const legacy = example ? "zero" : `${p}legacy`;
    const advanceEarned = example ? "zero" : `${p}legacyEarned`;
    service.push(cohort);
    upfront.push(
      b.calc(
        `${p}prepaid`,
        "New cohort · monthly service prepaid",
        "percent",
        cohort,
        example ? "mix" : `${q}mix`,
      ),
    );
    const advance = b.calc(`${p}advance`, "Annual invoices", "multiply", upfront[m], "term");
    const earned = b.calc(
      `${p}earned`,
      "Service earned from advances",
      "sum",
      advanceEarned,
      ...upfront.slice(-12),
    );
    const sub = b.calc(
      `${p}sub`,
      schedule.online ? "Enterprise service" : "Subscription revenue",
      "sum",
      legacy,
      ...service.slice(-12),
    );
    const total = schedule.online
      ? b.calc(`${p}service`, "Enterprise and Online service", "sum", sub, `${p}online`)
      : sub;
    const monthly = b.calc(`${p}monthly`, "Monthly invoices", "subtract", total, earned);
    const invoices = b.calc(`${p}invoices`, "Subscription billings", "sum", advance, monthly);
    const paid = b.calc(`${p}paid`, "Same-month receipts", "percent", invoices, "paid");
    b.calc(`${p}collections`, "Collections incl. opening receivables", "sum", ar, paid);
    ar = b.calc(`${p}ar`, "Closing receivables", "subtract", invoices, paid);
    deferred = b.calc(
      `${p}deferred`,
      "Closing deferred revenue",
      "roll",
      deferred,
      advance,
      earned,
    );
  }
}

export function subscriptions(b: Book) {
  b.input("price", "1003.17", {
    label: "Opening monthly price",
    detail:
      "Assume $1,003.17 per customer each month, based on Q3 2026 annualized average revenue of $12,038 divided by 12.",
    evidence: ["2026Q3.annualRate"],
  });
  buildSchedule(b, hub);
}

export function buildSchedule(b: Book, schedule: Schedule) {
  const { start, periods, opening, runoff, online } = schedule;
  const count = (label: string) => ({
    label: online ? label.replace(/customers/i, "Enterprise units") : label,
    unit: online ? ("Enterprise units" as const) : ("customers" as const),
  });
  const timeline = calendar(schedule);
  let remaining = `${start}.customers`,
    customers = remaining;
  for (const quarter of periods) {
    const q = `${quarter}.`;
    const change = b.calc(
      `${q}change`,
      "Price adjustment per month",
      "percent",
      "price",
      `${q}priceChange`,
    );
    const price = b.calc(`${q}price`, "New and renewal price", "sum", "price", change);
    const months = timeline.flatMap(({ quarter: period, month }, m) => {
      if (period !== quarter) return [];
      const p = `${month}.`;
      let eligible: string;
      if (m < 12) {
        const total = opening;
        const size =
          schedule.openingRenewals?.[m] ?? Math.floor(total / 12) + (m < total % 12 ? 1 : 0);
        eligible = b.input(`${p}eligible`, size, {
          ...count("Customers up for renewal"),
          detail: schedule.openingRenewals
            ? "Assumed renewal schedule. After January, about 10% of remaining opening units renew each month from February through September, with the balance in October."
            : "Opening accounts split evenly over 12 renewal months, with the remainder in the first months.",
          evidence: [`${start}.customers`],
        });
        remaining = b.calc(
          `${p}remaining`,
          count("Customers awaiting renewal"),
          "subtract",
          remaining,
          eligible,
        );
      } else {
        eligible = b.calc(
          `${p}eligible`,
          {
            ...count("Customers up for renewal"),
            detail: "Contracts signed or renewed twelve months earlier reach their anniversary.",
          },
          "copy",
          `${timeline[m - 12].month}.joined`,
        );
      }
      b.calc(`${p}legacy`, "Service before renewal", "multiply", remaining, "price");
      const run = b.input(`${p}weight`, runoff[m] ?? 0, {
        label: "Opening deferred revenue earned",
        unit: "%",
        detail:
          "Assumed declining share as opening contracts renew. The 12 monthly shares sum to 100%.",
      });
      b.calc(
        `${p}legacyEarned`,
        "Service from opening advances",
        "percent",
        `${start}.deferredCurrent`,
        run,
      );
      const lost = b.calc(`${p}lost`, count("Lost at renewal"), "percent", eligible, `${q}churn`);
      customers = b.calc(
        `${p}customers`,
        count("Ending customers"),
        "roll",
        customers,
        `${q}newCustomers`,
        lost,
      );
      const joined = b.calc(
        `${p}joined`,
        count("New and renewed customers"),
        "roll",
        eligible,
        `${q}newCustomers`,
        lost,
      );
      b.calc(`${p}cohort`, "Monthly service for this cohort", "multiply", joined, price);
      return p;
    });
    for (const [k, label] of Object.entries({
      sub: online ? "Enterprise revenue proxy" : "Subscription revenue",
      advance: "Advance billings",
      earned: "Earned from advances",
      invoices: "Subscription billings",
      collections: "Collections",
      lost: "Losses at renewal",
      eligible: "Customers up for renewal",
    })) {
      b.calc(
        q + k,
        k === "lost" || k === "eligible" ? count(label) : label,
        "sum",
        ...months.map((p) => p + k),
      );
    }
    b.calc(
      `${q}customers`,
      count(online ? "Enterprise account equivalents" : "Ending customers"),
      "copy",
      customers,
    );
    b.calc(`${q}ar`, "Accounts receivable, net", "copy", `${months[months.length - 1]}ar`);
    b.calc(
      `${q}deferred`,
      {
        label: "Deferred revenue",
        detail: "Long-term opening obligations remain unearned throughout the forecast.",
      },
      "copy",
      `${months[months.length - 1]}deferred`,
    );
  }
  invoiceSchedule(b, schedule);
}

export function checkMonths(read: ReadCell, schedule: Schedule = hub) {
  const { start, runoff } = schedule;
  const timeline = calendar(schedule);
  const month = (i: number) => timeline[i].month;
  for (const [i, { month: m, quarter }] of timeline.entries()) {
    const p = i === 0 ? `${start}.` : `${month(i - 1)}.`,
      q = `${quarter}.`;
    reconcile(read, m, "customers", `${p}customers`, `${q}newCustomers`, `-${m}.lost`);
    reconcile(read, m, "ar", `${p}ar`, `${m}.invoices`, `-${m}.collections`);
    reconcile(read, m, "deferred", `${p}deferred`, `${m}.advance`, `-${m}.earned`);
    // Independent check: active contracts are unrenewed customers plus only the last 12 cohorts.
    const active = Array.from({ length: Math.min(i + 1, 12) }, (_, j) => `${month(i - j)}.joined`);
    reconcile(read, m, "customers", `${month(Math.min(i, 11))}.remaining`, ...active);
    if (
      read(`${m}.legacyEarned`).gt(read(`${m}.legacy`)) ||
      read(`${m}.monthly`).lt(0) ||
      read(`${m}.deferred`).lt(read(`${start}.deferredLong`))
    )
      throw new Error(`${m} advance service exceeds obligations`);
  }
  // A short forecast closes with some opening contracts still awaiting renewal.
  const covered = timeline.slice(0, 12);
  reconcile(
    read,
    start,
    "customers",
    ...covered.map(({ month }) => `${month}.eligible`),
    ...(covered.length < 12 ? [`${month(covered.length - 1)}.remaining`] : []),
  );
  const unearned = runoff.slice(covered.length).reduce((a, b) => a + b, 0);
  const opening = read(`${start}.deferredCurrent`);
  const balance = covered.reduce((v, m) => v.minus(read(`${m.month}.legacyEarned`)), opening);
  if (!balance.eq(opening.times(unearned).div(100)))
    throw new Error(`${start} deferred revenue runoff does not reconcile`);
}

// The isolated contract uses the same invoice and recognition rules with immediate payment.
export function billingExample(mix: 0 | 100) {
  const b = new Book();
  b.input("zero", 0, { label: "Opening balance" });
  b.input("contract", 100, { label: "Monthly service" });
  b.input("mix", mix, { label: "Annual billing", unit: "%" });
  const sample = { ...hub, periods: forecast };
  const timeline = calendar(sample);
  invoiceSchedule(b, sample, true);
  const g = new Graph(b.inputs, b.rules);
  return forecast.map((_, q) => {
    const cumulative = (key: string) =>
      Array.from({ length: (q + 1) * 3 }, (_, i) => g.value(`${timeline[i].month}.${key}`))
        .reduce((a, v) => a.plus(v))
        .toNumber();
    const earned = cumulative("sub"),
      collections = cumulative("collections");
    const end = `${timeline[q * 3 + 2].month}.`;
    return {
      earned,
      net: earned,
      collections,
      cash: collections,
      ar: g.value(`${end}ar`).toNumber(),
      deferred: g.value(`${end}deferred`).toNumber(),
      equity: earned,
    };
  });
}
