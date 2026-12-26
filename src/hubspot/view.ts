import "./hubspot.css";
import * as hub from "./history.ts";
import * as zoomData from "../zoom/history.ts";
import { ZoomForecast, defaults as zoomDefaults } from "../zoom/model.ts";
import { type Draft, errors } from "../public/forecast.ts";
import { HubForecast, defaults as hubDefaults } from "./model.ts";
import {
  compare,
  example,
  fmt,
  inspect,
  metrics,
  metricName,
  percent,
  thousands,
  zoomQuarter,
  type Open,
} from "./details.ts";
export { hubGuide, zoomGuide } from "./details.ts";

const hubStatements = {
  "Income statement": [
    "sub",
    "other",
    "revenue",
    "cost",
    "gross",
    "opex",
    "operating",
    "nonop",
    "tax",
    "net",
  ],
  "Balance sheet": [
    "cash",
    "ar",
    "investments",
    "ppe",
    "otherAssets",
    "assets",
    "ap",
    "deferred",
    "debt",
    "otherLiab",
    "liabilities",
    "equity",
    "total",
    "restricted",
  ],
  "Cash flow": [
    "net",
    "noncash",
    "working",
    "ocf",
    "icf",
    "fin",
    "fx",
    "opening",
    "closing",
    "restricted",
    "cash",
  ],
};
const tabs = Object.keys(hubStatements) as (keyof typeof hubStatements)[];
const highlights = [
  "gross",
  "revenue",
  "operating",
  "net",
  "ocf",
  "closing",
  "assets",
  "total",
  "liabilities",
];
export function mountPublicModel(
  root: HTMLElement,
  open: Open,
  paintIcons: () => void,
  zoom: boolean,
) {
  const g = zoom ? new ZoomForecast() : new HubForecast();
  const { drivers, forecast } = g,
    keys = Object.keys(drivers);
  const defaults: Draft = zoom ? zoomDefaults : hubDefaults;
  const { actuals, lines } = zoom ? zoomData : hub;
  const estimate = zoom ? undefined : hub.estimate;
  const statements = zoom
    ? { ...hubStatements, "Income statement": zoomData.income, "Balance sheet": zoomData.balance }
    : hubStatements;
  const name = zoom ? "Zoom" : "HubSpot";
  const quarters = [...actuals, ...(zoom ? forecast : hub.projected)];
  const reconciled = `Reconciled · ${quarters.length - actuals.length} quarters`;
  const category = (q: string) =>
    q === estimate ? "Estimate" : forecast.includes(q) ? "Forecast" : "Actual";
  const date = (q: string) => (zoom ? zoomQuarter(q).label : `${q.slice(4)} ${q.slice(0, 4)}`);
  const options = (values: string[]) =>
    values
      .map(
        (q) => `<option value="${q}">${date(q) + (q === estimate ? " · Estimate" : "")}</option>`,
      )
      .join("");

  const fields = keys
    .map(
      (k) => `<div><label for="hs-${k}">${drivers[k].label}</label>
<div class="input"><input id="hs-${k}" aria-describedby="msg-${k}" inputmode="${k === "newCustomers" ? "numeric" : "decimal"}" autocomplete="off" value="${defaults[k]}">
<span>${k === "newCustomers" ? "/ mo" : "%"}</span></div><small class="negative" id="msg-${k}"></small></div>`,
    )
    .join("");

  let statement = tabs[0],
    selected = forecast[0];
  const draft = { ...defaults };
  root.innerHTML = `
 <div class="heading">
  <div><h1>${name} forecast <span>${zoom ? "FY 2027–2028" : "2027"}</span></h1>
   <p>Latest filing ${zoom ? "Nov 24" : "Nov 4"}, 2026 · Independent educational forecast, no company guidance</p>
  </div>
  <div class="actions"><label for="hub-quarter">View quarter</label>
   <select id="hub-quarter">${options(quarters)}</select>
   <button class="primary" id="hub-compare"><i data-icon="GitCompareArrows"></i>${zoom ? "Compare scenarios" : "Compare quarters"}</button></div>
 </div>
 <section class="hub-outlook" aria-label="Annual revenue" aria-live="polite"></section>
 <section class="hub-cards" aria-label="Quarter summary" aria-live="polite"></section>
 <section class="panel hub-drivers">
  <div class="title"><h2><i data-icon="SlidersHorizontal"></i>Scenario drivers</h2>
   <label for="hub-start">Effective from</label><select id="hub-start">${options(forecast)}</select>
   <button id="hub-reset"><i data-icon="RotateCcw"></i>Reset scenario</button>
  </div>
  <div id="hub-fields">${fields}</div>
  <div role="alert"></div>
  <div class="hub-help"><span>${zoom ? "Enterprise units represent $1,000 of monthly revenue. Annual billing applies to Enterprise contracts." : "Price and billing apply to new and renewing contracts. Churn applies once at annual renewal."}</span>
   <button id="hub-price">Try +5% pricing</button><button id="hub-example">Billing example</button></div>
 </section>
 <section class="panel forecast">
  <div class="title"><div class="switch" role="group" aria-label="Financial statements">${tabs.map((name, i) => `<button data-tab="${i}">${name}</button>`).join("")}</div>
  <span class="hint"><i data-icon="MousePointerClick"></i>Select a figure to trace it</span>
  <span class="hub-status" role="status"></span></div>
  <div class="scroll" id="hub-scroll" tabindex="0" role="region" aria-label="Quarterly statement"><table id="hub-table"></table></div>
 </section>
 <div class="hub-foot"><span>USD thousands · Rounded for display · Restricted cash is included in other assets.</span><span>${zoom ? "FY 2027 · Q1–Q3 reported · Q4 forecast &nbsp; | &nbsp; FY 2028 · All quarters forecast" : "Q4 2024 – Q3 2026 actuals · Q4 2026 estimate · 2027 forecast"}</span></div>`;
  function get<T extends HTMLElement = HTMLElement>(selector: string) {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing element ${selector}`);
    return element;
  }
  const picker = get<HTMLSelectElement>("#hub-quarter"),
    effective = get<HTMLSelectElement>("#hub-start");
  const table = get<HTMLTableElement>("#hub-table"),
    scroll = get("#hub-scroll"),
    status = get(".hub-status");
  const field = (k: string) => get<HTMLInputElement>(`#hs-${k}`);
  const comparison = get<HTMLButtonElement>("#hub-compare");
  const tabButtons = root.querySelectorAll<HTMLButtonElement>("[data-tab]");
  picker.value = selected;
  const show = (q: string) => (q === selected ? " hub-focus" : "");
  function render(reveal = false) {
    const total = g.value("2027.revenue"),
      prior = g.value("2026.revenue");
    const billions = (v: typeof total) => `$${fmt(v.div(1000000000), 3)}B`;
    const outlook = get(".hub-outlook");
    if (zoom) {
      const next = g.value("2028.revenue");
      const annual = (
        id: string,
        title: string,
        dates: string,
        value: typeof total,
        note: string,
      ) =>
        `<button data-cell="${id}"><span>${title}<small>${dates}</small></span><span><strong>${billions(value)}</strong><small>${note}</small></span></button>`;
      outlook.innerHTML = [
        annual(
          "2028.revenue",
          "FY 2028 revenue",
          "Feb 1, 2027 – Jan 31, 2028",
          next,
          `${percent(next.minus(total), total)} YoY`,
        ),
        annual(
          "2027.revenue",
          "FY 2027 revenue",
          "Feb 1, 2026 – Jan 31, 2027",
          total,
          `${percent(total.minus(prior), prior)} YoY`,
        ),
        annual(
          "2026-01.ytd.revenue",
          "FY 2026 actual",
          "Feb 1, 2025 – Jan 31, 2026",
          prior,
          "Form 10-K",
        ),
      ].join("");
    } else
      outlook.innerHTML = `
      <button data-cell="2027.revenue">FY 2027 revenue <strong>${billions(total)}</strong></button>
      <span>${percent(total.minus(prior), prior)} vs</span>
      <button data-cell="2026.revenue">FY 2026 estimate <b>${billions(prior)}</b></button>
      <span class="hub-window">8 reported quarters · Q4 2026 estimated</span>`;
    get(".hub-cards").innerHTML = metrics
      .map((k, i) => {
        const id = `${selected}.${k}`,
          v = g.value(id),
          base = g.value(id, true),
          d = v.minus(base);
        const diff = `${fmt(d.div(1000000), 2, true)}M · ${percent(d, base)} vs base`;
        return `<button class="panel" data-cell="${id}"><span><i data-icon="${["Coins", "TrendingUp", "Repeat", "ChartColumn"][i]}"></i>${metricName(k)}</span>
   <strong>$${fmt(v.div(1000000), 2)}M</strong><small>${forecast.includes(selected) ? diff : `${date(selected)} · ${category(selected)}`}</small></button>`;
      })
      .join("");
    paintIcons();
    tabButtons.forEach((btn, i) => {
      btn.setAttribute("aria-pressed", String(tabs[i] === statement));
    });
    const cls = (q: string) =>
      (q === estimate ? "hub-estimate" : forecast.includes(q) ? "hub-future" : "") +
      (q === forecast[0] ? " hub-boundary" : "") +
      show(q);
    table.setAttribute("aria-label", `${statement} in USD thousands`);
    table.innerHTML = `<thead><tr><th scope="col">USD thousands</th>${quarters.map((q) => `<th scope="col" class="${cls(q)}"><button data-q="${q}" aria-pressed="${q === selected}">${date(q)}${zoom ? `<small>${zoomQuarter(q).end}</small>` : ""}<small>${category(q)}</small></button></th>`).join("")}</tr></thead>
   <tbody>${statements[statement]
     .map(
       (k) =>
         `<tr class="${highlights.includes(k) ? "hub-total" : ""}"><th scope="row">${lines[k]}</th>${quarters
           .map((q) => {
             const id = `${q}.${k}`;
             return `<td class="${cls(q)}"><button data-cell="${id}" title="${lines[k]} · ${date(q)}">${thousands(g.value(id))}</button></td>`;
           })
           .join("")}</tr>`,
     )
     .join("")}</tbody>`;
    if (reveal) revealSelected();
  }
  function revealSelected() {
    if (selected === quarters.at(-1)) {
      scroll.scrollLeft = scroll.scrollWidth;
      return;
    }
    const active = get("thead .hub-focus");
    const labelWidth = table.rows[0].cells[0].getBoundingClientRect().width;
    const space = scroll.clientWidth - labelWidth - active.getBoundingClientRect().width;
    const previous = active.previousElementSibling?.getBoundingClientRect().width ?? 0;
    const inset = space >= previous - 1 ? Math.max(previous, space / 2) : Math.max(0, space / 2);
    scroll.scrollLeft = Math.max(
      0,
      active.getBoundingClientRect().left - table.getBoundingClientRect().left - labelWidth - inset,
    );
  }
  if (zoom) {
    let width = scroll.clientWidth;
    new ResizeObserver(() => {
      if (!scroll.clientWidth || scroll.clientWidth === width) return;
      width = scroll.clientWidth;
      revealSelected();
    }).observe(scroll);
  }
  function choose(q: string) {
    selected = q;
    picker.value = q;
    render(true);
  }
  function update() {
    draft.effective = effective.value;
    for (const k of keys) draft[k] = field(k).value;
    const invalid = errors(draft, drivers, forecast);
    for (const k of keys) {
      field(k).setAttribute("aria-invalid", String(!!invalid[k]));
      get(`#msg-${k}`).textContent = invalid[k] ?? "";
    }
    const alert = get("[role=alert]");
    try {
      g.update(draft);
      alert.textContent = "";
      status.textContent = reconciled;
      comparison.disabled = false;
      render();
    } catch (err) {
      alert.textContent = `${err instanceof Error ? err.message : "Invalid scenario"}. Showing the last valid forecast.`;
      status.textContent = "Last valid forecast";
      comparison.disabled = true;
    }
  }
  for (const k of keys) {
    field(k).oninput = update;
    field(k).onfocus = () => field(k).select();
  }
  effective.onchange = () => {
    update();
    if (zoom && !comparison.disabled) choose(draft.effective);
  };
  picker.onchange = () => choose(picker.value);
  get("#hub-reset").onclick = () => {
    effective.value = defaults.effective;
    for (const k of keys) field(k).value = defaults[k];
    update();
  };
  comparison.onclick = () => compare(g, open);
  get("#hub-price").onclick = () => {
    field("priceChange").value = "5";
    update();
    if (!comparison.disabled) choose(draft.effective);
  };
  get("#hub-example").onclick = () => open("Billing example", example(zoom));
  tabButtons.forEach((btn, i) => {
    btn.onclick = () => {
      statement = tabs[i];
      render(true);
    };
  });
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const btn = event.target.closest("button");
    if (btn?.dataset.cell) inspect(g, open, btn.dataset.cell);
    if (btn?.dataset.q) {
      choose(btn.dataset.q);
      get("thead .hub-focus button").focus({ preventScroll: true });
    }
  });
  status.textContent = reconciled;
  render(true);
}
