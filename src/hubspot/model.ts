import type { ReadCell } from "../engine.ts";
import { forecast, projected, lastActual, historyBook, lines } from "./history.ts";
import { buildPeriod, checkPeriods, PublicForecast } from "../public/forecast.ts";
import { checkMonths, subscriptions } from "./subscriptions.ts";

export const drivers = {
  newCustomers: {
    label: "New customers",
    value: "5333",
    min: 0,
    max: 100000,
    detail:
      "Monthly additions at the start of each month. Approximate the year to September 2026 net increase plus assumed annual losses, spread over 12 months.",
  },
  churn: {
    label: "Churn at renewal",
    value: "10",
    min: 0,
    max: 100,
    detail:
      "Assumed percentage lost once per annual renewal, before service. Uses expected counts, including fractions.",
  },
  priceChange: {
    label: "Price change",
    value: "0",
    min: -99,
    max: 100,
    detail: "Change from $1,003.17 a month on new and renewing 12-month contracts only.",
  },
  delivery: {
    label: "Delivery cost change",
    value: "0",
    min: -100,
    max: 100,
    detail:
      "Relative change to the 16.98% baseline cost share. Pay 90% of cash costs this quarter and 10% next quarter.",
  },
  spend: {
    label: "Operating spend change",
    value: "0",
    min: -100,
    max: 100,
    detail:
      "Change in cash operating expenses vs. last year’s matching quarter. Same payment terms as delivery costs.",
  },
  mix: {
    label: "Annual upfront",
    value: "50",
    min: 0,
    max: 100,
    detail:
      "Share of new and renewing contracts invoiced annually. The rest pay monthly. Both earn revenue monthly.",
  },
};
export type Driver = keyof typeof drivers;
export const keys = Object.keys(drivers) as Driver[];
export type Scenario = Record<Driver | "effective", string>;
export const defaults: Scenario = Object.freeze({
  effective: forecast[0],
  ...(Object.fromEntries(keys.map((k) => [k, drivers[k].value])) as Record<Driver, string>),
});

function build() {
  const b = historyBook();
  b.input("quarters", 4, {
    label: "Quarters per year",
    unit: "quarters",
    detail: "Spread annual spending evenly over four calendar quarters.",
  });
  // Last twelve months = prior fiscal year plus current YTD less prior YTD.
  for (const k of ["sbc", "da", "cost", "revenue", "purchases"]) {
    const equipment = k === "purchases";
    b.calc(
      `ttm.${k}`,
      `${lines[k]} · 12 months to September 2026`,
      "roll",
      equipment ? "2025Q4.purchases" : `2025Q4.ytd.${k}`,
      equipment ? "2026Q3.purchases" : `2026Q3.ytd.${k}`,
      equipment ? "2026Q3.priorPurchases" : `2025Q3.ytd.${k}`,
    );
  }
  b.input("costRate", "16.98", {
    label: "Delivery cost share",
    unit: "%",
    detail:
      "Assume a flat share near trailing 12-month cost of revenue divided by sales. All modeled delivery costs are cash expenses.",
    evidence: ["ttm.cost", "ttm.revenue"],
  });
  b.input("carry", 10, {
    label: "Unpaid cash costs at quarter end",
    unit: "%",
    detail: "Pay the remaining balance next quarter.",
  });
  b.input("taxRate", -25, {
    label: "Tax on positive pretax income",
    unit: "%",
    detail: "Signed expense, paid in the same quarter. No loss credit or deferred taxes.",
  });
  b.input("zero", 0, {
    label: "No modeled activity",
    detail: "No financing, exchange movements or nonoperating income in this exercise.",
  });
  subscriptions(b);
  for (const [i, quarter] of projected.entries()) {
    const q = `${quarter}.`,
      prior = `${projected[i - 1] ?? lastActual}.`,
      lastYear = `${Number(quarter.slice(0, 4)) - 1}${quarter.slice(4)}.`;
    for (const k of keys) {
      const d = drivers[k];
      b.input(q + k, d.value, {
        label: d.label,
        unit: k === "newCustomers" ? "customers" : "%",
        detail: d.detail,
        evidence: k === "newCustomers" ? ["2026Q3.customers", "2026Q3.priorCustomers"] : undefined,
      });
    }
    b.calc(
      `${q}other`,
      { label: lines.other, detail: "Repeat the same quarter last year and collect immediately." },
      "copy",
      `${lastYear}other`,
    );
    for (const k of ["da", "sbc"])
      b.calc(
        q + k,
        {
          label: lines[k],
          detail:
            "One quarter of the expense for the year to September 2026. Allocated to operating expenses.",
        },
        "divide",
        `ttm.${k}`,
        "quarters",
      );
    b.calc(
      `${q}expenseBase`,
      {
        label: "Cash operating expense proxy",
        detail: "Prior-year quarterly operating expenses less modeled quarterly noncash expenses.",
      },
      "subtract",
      `${lastYear}opex`,
      `${q}noncash`,
    );
    b.calc(
      `${q}icf`,
      {
        label: lines.icf,
        detail:
          "One quarter of trailing 12-month equipment purchases. No other investing activity.",
      },
      "divide",
      "ttm.purchases",
      "quarters",
    );
    buildPeriod(b, q, prior, lines, "debt");
  }
  b.calc("2027.revenue", "FY 2027 revenue", "sum", ...forecast.map((q) => `${q}.revenue`));
  b.calc(
    "2026.revenue",
    {
      label: "FY 2026 revenue estimate",
      detail: "The filed nine months plus the fixed Q4 estimate.",
    },
    "sum",
    "2026Q3.ytd.revenue",
    "2026Q4.revenue",
  );
  return b;
}

function validate(read: ReadCell) {
  checkMonths(read);
  checkPeriods(read, projected, lastActual);
}
export class HubForecast extends PublicForecast {
  constructor(draft: Scenario = defaults) {
    super(build(), drivers, forecast, validate, draft);
  }
}
