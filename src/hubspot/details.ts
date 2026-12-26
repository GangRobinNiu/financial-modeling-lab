import type { Decimal } from "decimal.js";
import { lines, snapshot } from "./history.ts";
import type { PublicForecast } from "../public/forecast.ts";
import { ZoomForecast, zoomTimeline } from "../zoom/model.ts";
import { snapshot as zoomSnapshot } from "../zoom/history.ts";
import { billingExample } from "./subscriptions.ts";

export type Open = (title: string, html: string, wide?: boolean) => void;
export function fmt(n: Decimal, places = 0, sign = false) {
  const rounded = n.toFixed(places);
  const [whole, part] = rounded.replace("-", "").split(".");
  const prefix = n.toDecimalPlaces(places).isZero() ? "" : n.isNegative() ? "−" : sign ? "+" : "";
  return prefix + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (part ? `.${part}` : "");
}
export const thousands = (n: Decimal) => fmt(n.div(1000));
export function percent(delta: Decimal, base: Decimal) {
  return base.isZero() ? "—" : `${fmt(delta.div(base.abs()).times(100), 1, true)}%`;
}
export const metrics = ["revenue", "operating", "ocf", "cash"];
export const metricName = (k: string) =>
  k === "cash" ? "Ending cash" : k === "operating" ? "Operating profit" : lines[k];
export const hubGuide = `
<h3>HubSpot · 2027 forecast</h3>
<p>The last eight reported quarters run from Q4 2024 through Q3 2026. HubSpot filed the latest 10-Q on Nov 4, 2026. Inspect a reported figure to find its filing. Completed Q4 flows use the full year less nine months.</p><h3>Where 2027 begins</h3><p>Q4 2026 is a fixed estimate using the base assumptions. Its closing balances become the opening balances for 2027. The FY 2026 estimate adds filed nine-month revenue to that quarter. Click either annual total to see its inputs.</p>
<h3>Try changing the timing</h3>
<p>Move annual upfront billing from 50% to 100%. Compare quarters and follow cash back to operating cash flow. This changes collections and deferred revenue while service and profit stay the same. The billing example isolates one $1,200 contract.</p>
<h3>Independent assumptions</h3>
<p>The 311,704 customers reported at September 30, 2026 renew over the next 12 months. Contracts signed in Q4 2026 renew again in Q4 2027. At each month’s start 10% of eligible customers leave in the base case and 5,333 new customers join. Customer counts alone cannot establish churn or additions. A $1,003.17 monthly price approximates $12,038 annualized Q3 revenue per customer divided by 12. Changes apply only at sign-up or renewal. Each contract earns revenue evenly for 12 months.</p>
<p>Opening current deferred revenue runs off over the year. Long-term advances remain outstanding. Collect September receivables in October 2026, then collect 80% in the invoice month and 20% the next. Other revenue repeats last year and is collected immediately.</p>
<p>Delivery costs start at 16.98% of sales. Operating expenses start from last year’s matching quarter. Changes affect cash expenses. Pay 90% this quarter and the rest next quarter. Pay 25% tax on positive pretax profit.</p>
<p>Repeat the average quarterly depreciation and amortization, stock compensation and equipment purchases for the year ended September 2026. Charge all depreciation and amortization to equipment and credit stock compensation to equity. Hold investments, restricted cash, debt and other balances flat. Assume no financing, FX or other income. Negative cash signals a funding need.</p>
<p>Select any statement amount to trace it. All scenarios are educational and independent of HubSpot. Changes stay in this tab until reload.</p>`;

export const zoomGuide = `
<h3>Zoom Communications · FY 2027–2028</h3>
<p>Zoom’s FY 2027 runs from February 1, 2026 through January 31, 2027. Its first three quarters ended in April, July and October 2026. The November 24 filing reports results through October 31. The eight historical quarters are fixed.</p>
<p>Q4 covers November 2026 through January 2027. Opening balances come directly from October. Click FY 2027 revenue to see the reported nine months plus the Q4 forecast. FY 2026 revenue comes from the 10-K for the year ended January 31, 2026.</p>
<p>FY 2028 runs from February 1, 2027 through January 31, 2028. The four forecast quarters end in April, July, October and January. Click FY 2028 revenue to inspect all four inputs. Opening cash and balances carry over from Q4 FY2027.</p>
<p>View quarter controls the summary cards. Effective from applies all scenario edits from that quarter onward. Choose Q1 FY2028 to leave FY 2027 at its base values.</p>
<h3>What changes recurring revenue?</h3>
<p>Enterprise customers supplied 62.4% of October quarter revenue. A modeled Enterprise unit represents $1,000 of monthly revenue. Our 268,453 opening units and 4,008 monthly additions are estimates. We assume 10% annual renewal churn and 50% annual upfront billing. An Enterprise contract locks its price for twelve months.</p>
<p>Online customers pay monthly. Set Online monthly churn above its reported 2.8% to see how losses accumulate with replacement sales held flat. A price change applies to Online service and new or renewing Enterprise contracts. Contracts that begin in Q4 FY2027 renew in Q4 FY2028.</p>
<h3>Following the cash</h3>
<p>We assume 16%, 14% and 13% of opening current deferred revenue is earned in November, December and January, respectively. The remaining 57% is earned from February through September 2027. We assume 20,134 opening Enterprise units renew each month from February to September and the last 40,267 renew in October. Collect October receivables in November, then 80% of invoices immediately and 20% next month. Pay 90% of costs this period and the rest next period.</p>
<p>Delivery costs start at 22.36% of revenue. Other spending and noncash charges use trailing monthly averages. Assume 25% tax on positive income. Investments and other balances stay flat. The exercise excludes future investment gains, interest, financing and FX. The projections are independent educational assumptions.</p>`;

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const monthName = (month: string) => monthFormat.format(new Date(`${month}-01T00:00:00Z`));

export function zoomQuarter(period: string) {
  const projected = zoomTimeline.findLast(({ quarter }) => quarter === period);
  if (projected)
    return { label: `${period.slice(4)} FY${period.slice(0, 4)}`, end: monthName(projected.month) };
  const year = Number(period.slice(0, 4));
  const month = Number(period.slice(5));
  const q = month === 1 ? 4 : (month - 1) / 3;
  return { label: `Q${q} FY${month === 1 ? year : year + 1}`, end: monthName(period) };
}

function zoomPeriod(when: string) {
  if (/^\d{4}$/.test(when)) return `FY ${when}`;
  const projected = zoomTimeline.find(({ month }) => month === when);
  if (projected) return `${monthName(when)} · ${zoomQuarter(projected.quarter).label}`;
  if (!/^\d{4}(-(?:01|04|07|10)|Q[1-4])$/.test(when)) return when;
  const quarter = zoomQuarter(when);
  return `${quarter.label} · ${quarter.end}`;
}

function describe(g: PublicForecast, id: string, base: boolean) {
  const note = g.notes[id],
    v = g.value(id, base);
  const unit = note.unit ?? "USD";
  const value =
    unit === "USD"
      ? `$${fmt(v, 2)}`
      : fmt(v, v.isInteger() ? 0 : 2) + (unit === "%" ? "%" : ` ${unit}`);
  const when = id.startsWith("ttm.")
    ? g instanceof ZoomForecast
      ? "Year to Oct 2026"
      : "Year to Sep 2026"
    : id.includes(".")
      ? id.split(".")[0]
      : "Model";
  const fiscalTotal = g instanceof ZoomForecast && /^\d{4}-01\.ytd\./.test(id);
  const period = fiscalTotal
    ? `FY ${when.slice(0, 4)} · year ended January 31`
    : (g instanceof ZoomForecast ? zoomPeriod(when) : when) +
      (id.includes(".ytd.")
        ? " · cumulative"
        : id.includes(".discrete.")
          ? " · filed quarter"
          : id.includes(".derived.")
            ? " · cumulative difference"
            : "");
  return {
    ...note,
    value,
    period,
    exact: `${v.toFixed()} ${unit}`,
  };
}

function quarterComparison(g: PublicForecast, id: string) {
  const base = g.value(id, true);
  const delta = g.value(id).minus(base);
  const unit = g.notes[id].unit ?? "USD";
  const suffix = unit === "%" ? " pp" : ` ${unit}`;
  return `<div class="hub-delta" role="group" aria-label="Quarter comparison">
    <span>Base</span><b>${describe(g, id, true).value}</b>
    <span>Scenario</span><b>${describe(g, id, false).value}</b>
    <span>Change</span><b>${fmt(delta, 2, true)}${suffix}</b>
    <span>Change %</span><b>${percent(delta, base)}</b>
  </div>`;
}

export function inspect(
  g: PublicForecast,
  open: Open,
  id: string,
  base = false,
  trail: string[] = [],
) {
  const n = describe(g, id, base),
    rule = g.rule(id);
  const zoom = g instanceof ZoomForecast;
  const f = n.filing === undefined ? undefined : (zoom ? zoomSnapshot : snapshot).filings[n.filing];
  const kind = f ? "Reported" : rule ? "Calculated" : "Assumed";
  const ref = (key: string) => {
    const d = describe(g, key, base);
    return `<button class="source" data-target="${key}"><span>${d.label}<small>${d.period}</small></span><b>${d.value}</b><span aria-hidden="true">›</span></button>`;
  };
  const period = id.split(".")[0];
  const comparable = g.forecast.includes(period) || id === "2027.revenue" || id === "2028.revenue";
  const scenario =
    comparable ||
    (zoom ? zoomTimeline.some(({ month }) => month === period) : id.startsWith("2027-"));
  const estimate = !zoom && /^2026(Q4|-(10|11|12))?\./.test(id);
  const context = scenario ? (base ? "· Base" : "· Scenario") : estimate ? "· Estimate" : "";
  let html = `<div class="hub-trail">${trail.length ? '<button id="hub-back">Back</button>' : ""}${kind} · ${n.period} ${context}</div>
  <div class="detail"><b>${n.label}</b><strong>${n.value}</strong></div>
  <p class="hub-note">${n.detail ?? ""}</p>`;
  if (comparable) html += quarterComparison(g, id);
  if (estimate)
    html +=
      "<p>Q4 2026 is a fixed model estimate. Its closing balances open the 2027 forecast.</p>";
  if (f)
    html += `<p>${zoom ? "Zoom Communications, Inc." : "HubSpot, Inc."} · Consolidated · Period ended ${f.end}<br>Filed ${f.filed} · ${f.accession}</p>
   <p><a href="${f.url}" target="_blank" rel="noopener noreferrer">Open SEC Form ${f.form} ↗</a></p>`;
  if (rule) {
    const labels = rule.refs.map((k) => g.notes[k].label);
    const op = {
      sum: " + ",
      subtract: " − ",
      multiply: " × ",
      percent: " × ",
      divide: " ÷ ",
      copy: "",
      roll: "",
      positive: "",
    }[rule.op];
    let formula = labels.join(op);
    if (rule.op === "roll") formula = `${labels[0]} + ${labels[1]} − ${labels[2]}`;
    if (rule.op === "percent") formula += " ÷ 100";
    if (rule.op === "positive") formula = `Greater of zero and ${labels[0]}`;
    html += `<div class="formula"><em>ƒx</em> ${formula}</div><h3>Direct inputs</h3>${rule.refs.map(ref).join("")}`;
  }
  if (n.comparison)
    html += `<h3>${f ? "Cumulative difference" : "Filed for comparison"}</h3>${ref(n.comparison)}`;
  if (n.evidence) html += `<h3>Reference figures</h3>${n.evidence.map(ref).join("")}`;
  html += `<details><summary>Unrounded value</summary><code>${n.exact}</code></details>`;
  open("Figure inspector", html);
  const dialog = document.querySelector("dialog");
  if (!dialog) return;
  dialog.scrollTop = 0;
  for (const target of dialog.querySelectorAll<HTMLButtonElement>("[data-target]")) {
    target.onclick = () => inspect(g, open, String(target.dataset.target), base, [...trail, id]);
  }
  const back = dialog.querySelector<HTMLButtonElement>("#hub-back");
  if (back)
    back.onclick = () => inspect(g, open, trail[trail.length - 1], base, trail.slice(0, -1));
  (back ?? dialog.querySelector<HTMLButtonElement>("#close"))?.focus();
}

export function compare(g: PublicForecast, open: Open) {
  const zoom = g instanceof ZoomForecast;
  const rows = g.forecast
    .map((q) =>
      [...metrics, "net", "deferred", "ar", "customers", "fin"]
        .map((k, i) => {
          const id = `${q}.${k}`,
            b = g.value(id, true),
            s = g.value(id),
            d = s.minus(b),
            scale = k === "customers" ? 1 : 1000;
          const amount = (v: Decimal, signed = false) => fmt(v.div(scale), 0, signed);
          return `<tr class="${i === 0 ? "hub-start" : ""}"><th>${zoom ? zoomQuarter(q).label : q} · ${zoom && k === "customers" ? "Enterprise units" : metricName(k)}</th><td><button data-base="${id}">${amount(b)}</button></td><td><button data-case="${id}">${amount(s)}</button></td><td>${amount(d, true)}</td><td>${percent(d, b)}</td></tr>`;
        })
        .join(""),
    )
    .join("");
  open(
    zoom ? "Compare scenarios" : "Compare quarters",
    `<p>USD thousands, except ${g instanceof ZoomForecast ? "Enterprise units" : "customer counts"}. Change is scenario less base, divided by the absolute base for %. A dash means the base is zero. Select either amount to inspect it.</p>
 <div class="scroll hub-compare"><table><thead><tr><th>Quarter · Metric</th><th>Base</th><th>Scenario</th><th>Change</th><th>%</th></tr></thead><tbody>${rows}</tbody></table></div>`,
    true,
  );
  for (const btn of document.querySelectorAll<HTMLButtonElement>(".hub-compare button")) {
    btn.onclick = () =>
      inspect(g, open, String(btn.dataset.base ?? btn.dataset.case), !!btn.dataset.base);
  }
}

export function example(zoom = false) {
  const monthly = billingExample(0),
    annual = billingExample(100);
  const labels = {
    earned: "Revenue",
    net: "Profit",
    collections: "Collections",
    cash: "Cash",
    ar: "Receivables",
    deferred: "Deferred revenue",
    equity: "Equity",
  };
  const rows = [0, 3]
    .map((i) =>
      Object.entries(labels)
        .map(([k, label]) => {
          const key = k as keyof (typeof monthly)[number];
          return `<tr><th>${i === 0 ? (zoom ? "Jan" : "Mar") : zoom ? "Oct" : "Dec"} · ${label}</th><td>$${monthly[i][key].toLocaleString("en-US")}</td><td>$${annual[i][key].toLocaleString("en-US")}</td></tr>`;
        })
        .join(""),
    )
    .join("");
  return `<h3>One contract · $1,200 for ${zoom ? "November through October" : "January through December"}</h3>
 <p>The customer pays each invoice immediately. By ${zoom ? "January" : "March"} 31, three months of service have earned $300 either way. Upfront billing brings in $900 more cash. The company owes $900 of future service, recorded as deferred revenue.</p>
 <div class="scroll"><table><thead><tr><th>Year to date · USD</th><th>Monthly</th><th>Upfront</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p>By ${zoom ? "October" : "December"} 31 the company has delivered all service. Both cases have the same cash and profit. This example excludes all other activity and is separate from the company forecast.</p>`;
}
