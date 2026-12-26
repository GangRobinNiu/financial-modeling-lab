import type { ReadCell } from "../engine.ts";
import { reconcile } from "../hubspot/history.ts";
import { buildSchedule, checkMonths, calendar, type Schedule } from "../hubspot/subscriptions.ts";
import {
  buildPeriod,
  checkPeriods,
  PublicForecast,
  type Drivers,
  type Draft,
} from "../public/forecast.ts";
import { forecast, fy2028, lastActual, lines, snapshot, zoomHistory } from "./history.ts";

export const drivers: Drivers = {
  newCustomers: {
    label: "New Enterprise units",
    value: "4008",
    min: 0,
    max: 100000,
    detail:
      "Assumed monthly additions in $1,000 monthly account equivalents. Approximate year-over-year unit growth plus annual losses, divided by 12.",
  },
  churn: {
    label: "Churn at renewal",
    value: "10",
    min: 0,
    max: 100,
    detail:
      "Assumed annual Enterprise losses at renewal. Each eligible unit renews once every twelve months.",
  },
  onlineChurn: {
    label: "Online monthly churn",
    value: String(snapshot.metrics.onlineChurn),
    min: 0,
    max: 100,
    detail:
      "Monthly share of Online recurring revenue lost. The base repeats the three-month average reported for October 2026.",
  },
  priceChange: {
    label: "Price change",
    value: "0",
    min: -99,
    max: 100,
    detail:
      "Change from the $1,000 Enterprise unit price on new and renewed contracts. Online subscriptions reprice monthly.",
  },
  delivery: {
    label: "Delivery cost change",
    value: "0",
    min: -100,
    max: 100,
    detail:
      "Relative change from the 22.36% trailing cost share. Pay 90% in this period, 10% next period.",
  },
  spend: {
    label: "Operating spend change",
    value: "0",
    min: -100,
    max: 100,
    detail: "Change the cash operating cost per month. Noncash charges remain fixed.",
  },
  mix: {
    label: "Annual upfront",
    value: "50",
    min: 0,
    max: 100,
    detail:
      "Share of new and renewed Enterprise contracts billed for twelve months upfront. The other contracts and Online customers pay monthly.",
  },
};
export const defaults: Draft = Object.freeze({
  effective: forecast[0],
  ...Object.fromEntries(Object.entries(drivers).map(([k, d]) => [k, d.value])),
});
const schedule: Schedule = {
  start: lastActual,
  periods: forecast,
  opening: 268453,
  fiscalYearEndMonth: 1,
  online: true,
  // Preserve Q4. Of the remaining 201,339 units, about 10% renew each month
  // from February to September. The rest renew in October at the end of the cycle.
  openingRenewals: [22372, 22371, 22371, ...Array(8).fill(20134), 40267],
  // 43% earned in Q4. Spread the other 57% in proportion to unrenewed
  // service, rounded to tenths of a percentage point with September as the residual.
  runoff: [16, 14, 13, 11.7, 10.4, 9.1, 7.8, 6.5, 5.2, 3.9, 2.4, 0],
};
export const zoomTimeline = calendar(schedule);

function build() {
  const b = zoomHistory();
  const last = `${lastActual}.`;
  b.input("price", 1000, {
    label: "Monthly Enterprise unit price",
    detail:
      "Modeling unit of $1,000 monthly recurring revenue. Zoom does not disclose this as a contract price.",
  });
  b.input("three", 3, {
    label: "Months in a full quarter",
    unit: "months",
    detail: "Three months of service in a standard quarter.",
  });
  const enterprise = b.calc(
    `${last}enterprise`,
    "Enterprise quarterly revenue proxy",
    "percent",
    `${last}revenue`,
    `${last}enterpriseShare`,
  );
  const online = b.calc(
    `${last}online`,
    "Online quarterly revenue proxy",
    "subtract",
    `${last}revenue`,
    enterprise,
  );
  b.input(`${last}customers`, schedule.opening, {
    label: lines.customers,
    unit: "Enterprise units",
    detail:
      "Assumed opening equivalents. Divide the latest quarterly Enterprise revenue proxy by three months and $1,000 per unit, then choose the nearest whole unit. Actual contract counts are unavailable.",
    evidence: [enterprise, "price"],
  });
  b.input("onlineStart", 161759963, {
    label: "Monthly Online revenue proxy",
    detail: "Assume one third of the October quarter’s residual revenue, to the nearest dollar.",
    evidence: [online],
  });
  const adds = b.calc(
    "onlineAdds",
    {
      label: "Monthly Online additions",
      detail:
        "Assume monthly replacement sales equal opening Online revenue times the disclosed monthly churn. Hold additions fixed when editing churn.",
    },
    "percent",
    "onlineStart",
    `${last}onlineChurn`,
  );
  b.input("costRate", "22.36", {
    label: "Delivery cost share",
    unit: "%",
    detail:
      "Trailing twelve months of cost of revenue divided by total revenue, expressed as a percentage to two decimal places.",
    evidence: ["ttm.cost", "ttm.revenue"],
  });
  b.input("carry", 10, {
    label: "Unpaid costs",
    unit: "%",
    detail:
      "Pay the opening balance and 90% of new costs. The remaining balance is due next period.",
  });
  b.input("taxRate", -25, {
    label: "Tax on positive income",
    unit: "%",
    detail: "Assumed signed tax expense paid in the same period, without loss credits.",
  });
  b.input("zero", 0, {
    label: "No modeled activity",
    detail:
      "No new financing, investment gains, interest or currency movements. Historical investment gains are excluded from recurring operating assumptions.",
  });
  for (const key of ["revenue", "cost", "opex", "purchases", "da", "sbc"]) {
    const suffix = key === "sbc" || key === "da" ? `.ytd.noncash.${key}` : `.ytd.${key}`;
    b.calc(
      `ttm.${key}`,
      `${lines[key]} · 12 months to October 2026`,
      "roll",
      `2026-01${suffix}`,
      `2026-10${suffix}`,
      `2025-10${suffix}`,
    );
  }
  b.calc("ttm.charges", "Noncash expense proxy", "sum", "ttm.da", "ttm.sbc");
  b.calc(
    "ttm.expenseBase",
    "Trailing cash operating expense proxy",
    "subtract",
    "ttm.opex",
    "ttm.charges",
  );
  const monthly = { da: 11066000, sbc: 59740000, purchases: -7444000, expenseBase: 156827000 };
  for (const [k, value] of Object.entries(monthly)) {
    b.input(`monthly.${k}`, value, {
      label: `${lines[k] ?? "Cash operating expense"} per month`,
      detail:
        "Fixed monthly assumption based on the trailing twelve months divided by twelve, set to the nearest $1,000.",
      evidence: [`ttm.${k}`],
    });
  }
  let previous = "onlineStart";
  for (const [i, period] of forecast.entries()) {
    const q = `${period}.`,
      prior = `${forecast[i - 1] ?? lastActual}.`;
    const months = zoomTimeline.filter(({ quarter }) => quarter === period);
    for (const [k, d] of Object.entries(drivers)) {
      b.input(q + k, d.value, {
        label: d.label,
        detail: d.detail,
        unit: k === "newCustomers" ? "Enterprise units" : "%",
        evidence:
          k === "newCustomers"
            ? [`${last}customers`, "2025-10.revenue", `${last}priorEnterpriseShare`]
            : k === "onlineChurn"
              ? [`${last}onlineChurn`]
              : undefined,
      });
    }
    const services: string[] = [];
    for (const { month } of months) {
      const m = `${month}.`;
      const loss = b.calc(
        `${m}onlineLost`,
        "Online recurring revenue lost",
        "percent",
        previous,
        `${q}onlineChurn`,
      );
      previous = b.calc(
        `${m}onlineBase`,
        "Online recurring revenue before pricing",
        "roll",
        previous,
        adds,
        loss,
      );
      const uplift = b.calc(
        `${m}onlinePrice`,
        "Online price adjustment",
        "percent",
        previous,
        `${q}priceChange`,
      );
      services.push(b.calc(`${m}online`, "Online service earned", "sum", previous, uplift));
    }
    b.calc(`${q}other`, lines.other, "sum", ...services);
    for (const k of Object.keys(monthly))
      b.calc(
        q + (k === "purchases" ? "icf" : k),
        lines[k] ?? "Cash operating expense proxy",
        "multiply",
        `monthly.${k}`,
        "three",
      );
    buildPeriod(b, q, prior, lines, "leaseLong");
  }
  buildSchedule(b, schedule);
  b.calc(
    "2027.revenue",
    {
      label: "FY 2027 revenue",
      detail:
        "Reported February–October 2026 revenue plus the Q4 forecast for November 2026 through January 2027.",
    },
    "sum",
    `${lastActual}.ytd.revenue`,
    "2027Q4.revenue",
  );
  b.calc("2026.revenue", "FY 2026 revenue", "copy", "2026-01.ytd.revenue");
  b.calc(
    "2028.revenue",
    {
      label: "FY 2028 revenue",
      detail: "Four forecast quarters from February 1, 2027 through January 31, 2028.",
    },
    "sum",
    ...fy2028.map((q) => `${q}.revenue`),
  );
  return b;
}

function validate(read: ReadCell) {
  checkMonths(read, schedule);
  reconcile(
    read,
    "2026",
    "revenue",
    "2025-04.revenue",
    "2025-07.revenue",
    "2025-10.revenue",
    "2026-01.revenue",
  );
  reconcile(
    read,
    "2027",
    "revenue",
    "2026-04.revenue",
    "2026-07.revenue",
    "2026-10.revenue",
    "2027Q4.revenue",
  );
  // Reconcile the quarterly total independently to the twelve months of earned service.
  reconcile(
    read,
    "2028",
    "revenue",
    ...zoomTimeline.slice(3).map(({ month }) => `${month}.service`),
  );
  checkPeriods(read, forecast, lastActual, false);
  for (const q of forecast)
    reconcile(read, q, "invoices", `${q}.revenue`, `${q}.advance`, `-${q}.earned`);
}
export class ZoomForecast extends PublicForecast {
  constructor(draft: Draft = defaults) {
    super(build(), drivers, forecast, validate, draft);
  }
}
