import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  BookOpen,
  CalendarDays,
  ChartColumn,
  ChartLine,
  Coins,
  createElement,
  GitCompareArrows,
  MousePointerClick,
  Percent,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  X,
} from "lucide";
import {
  base,
  drivers,
  errorFor,
  Forecast,
  isMoney,
  keys,
  periods,
  presets,
  rows,
  unit,
  type Inputs,
  type Scenario,
} from "./model.ts";
import { format, metrics, months, summaryText } from "./format.ts";
import { chart } from "./chart.ts";
import { compare, inspect } from "./details.ts";
import { mountPublicModel, hubGuide, zoomGuide } from "./hubspot/view.ts";

const icons = {
  BookOpen,
  CalendarDays,
  ChartColumn,
  ChartLine,
  Coins,
  GitCompareArrows,
  MousePointerClick,
  Percent,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  TrendingUp,
  X,
};
function el<T extends HTMLElement = HTMLElement>(selector: string) {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element ${selector}`);
  return node;
}
function paintIcons() {
  for (const node of document.querySelectorAll<HTMLElement>("i[data-icon]")) {
    node.replaceWith(
      createElement(icons[node.dataset.icon as keyof typeof icons], {
        width: 17,
        height: 17,
        "aria-hidden": "true",
        "stroke-width": 1.9,
      }),
    );
  }
}
const scenarios = Object.keys(presets) as Scenario[];
const drafts: Record<Scenario, Inputs> = {
  Base: { ...base },
  Optimistic: { ...presets.Optimistic },
  Downside: { ...presets.Downside },
};
const models = {
  Base: new Forecast(),
  Optimistic: new Forecast(presets.Optimistic),
  Downside: new Forecast(presets.Downside),
};
const original = new Forecast();
let active: Scenario = "Base";
let bars = false;
const current = () => models[active];
const draw = () => chart(el("#chart"), current(), bars);
function modified(s: Scenario) {
  return keys.some((k) => !models[s].value(k).eq(presets[s][k]));
}
function render() {
  const model = current();
  const values = model.summary(),
    baseline = original.summary();
  el("#summary").innerHTML = metrics
    .map((label, i) => {
      const n = values[i],
        b = baseline[i];
      const delta = n && b ? n.minus(b) : null;
      const text = summaryText(n, i);
      return `<article class="panel"><div><i data-icon="${["Coins", "TrendingUp", "Percent", "Repeat"][i]}"></i>${label}</div>
      <strong class="${text.length > 12 ? "long" : ""}" title="${summaryText(n, i, true)}">${text}</strong>
      ${delta && !delta.isZero() ? `<small class="${delta.isNeg() ? "negative" : "positive"}">${format(delta, i === 2 ? "points" : "money", i === 2 ? 2 : 0, true)} vs base</small>` : ""}</article>`;
    })
    .join("");
  for (const [key, label] of Object.entries(rows))
    for (const i of periods) {
      const id = key + i,
        value = model.value(id),
        cell = el(`#${id}`);
      const money = isMoney(id);
      cell.textContent = format(value, money ? "money" : "count", money ? 0 : 2);
      cell.setAttribute("aria-label", `${months[i]} ${label} ${cell.textContent}`);
      cell.classList.toggle("negative", value.lt(0));
    }
  for (const s of scenarios) {
    const button = el(`#${s}`);
    button.setAttribute("aria-pressed", String(active === s));
    button.classList.toggle("modified", modified(s));
  }
  paintIcons();
  draw();
}

function check() {
  let valid = true;
  for (const k of keys) {
    const issue = errorFor(k, drafts[active][k]);
    el(`#error-${k}`).textContent = issue;
    el(`#${k}`).setAttribute("aria-invalid", String(!!issue));
    if (issue) valid = false;
  }
  el<HTMLButtonElement>("#compare").disabled = !valid;
  if (valid) current().set(drafts[active]);
  const status = el("#status");
  status.classList.toggle("negative", !valid);
  status.textContent = valid
    ? current().recalculated
      ? `Updated ${current().recalculated} of ${current().size} cells`
      : "Live calculations"
    : "Showing last valid forecast";
  render();
}
function select(s: Scenario) {
  active = s;
  for (const k of keys) el<HTMLInputElement>(`#${k}`).value = drafts[s][k];
  check();
}
for (const s of scenarios) {
  const button = document.createElement("button");
  button.id = s;
  button.textContent = s === "Base" ? "Base case" : s;
  button.onclick = () => select(s);
  el("#scenarios").append(button);
}
el("#fields").innerHTML = keys
  .map(
    (k) => `<div><label for="${k}">${drivers[k]}</label>
  <div class="input">${unit(k) === "money" ? "<span>$</span>" : ""}
  <input id="${k}" aria-describedby="error-${k}" inputmode="${unit(k) === "count" ? "numeric" : "decimal"}" autocomplete="off">
  <span>${unit(k) === "percent" ? "%" : unit(k) === "count" ? "customers" : "/ month"}</span></div>
  <small id="error-${k}" class="negative"></small></div>`,
  )
  .join("");
for (const k of keys) {
  const input = el<HTMLInputElement>(`#${k}`);
  input.oninput = () => {
    drafts[active][k] = input.value;
    check();
  };
  input.onfocus = () => input.select();
}
el("#reset").onclick = () => {
  drafts[active] = { ...presets[active] };
  select(active);
};
const toggles = document.querySelectorAll<HTMLButtonElement>("#mode button");
toggles.forEach((button, i) => {
  button.onclick = () => {
    bars = i === 1;
    toggles.forEach((b) => {
      b.setAttribute("aria-pressed", String(b === button));
    });
    draw();
  };
});
el("#grid").innerHTML =
  `<thead><tr><th scope="col">Metric</th>${months.map((m) => `<th scope="col">${m}</th>`).join("")}</tr></thead>
<tbody>${Object.entries(rows)
    .map(
      ([key, label]) =>
        `<tr class="${key}"><th scope="row">${label}</th>${periods.map((i) => `<td><button id="${key + i}"></button></td>`).join("")}</tr>`,
    )
    .join("")}</tbody>`;
const dialog = el<HTMLDialogElement>("dialog");
function open(title: string, html: string, wide = false) {
  dialog.classList.toggle("wide", wide);
  el("#modalTitle").textContent = title;
  el("#body").innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
el("#close").onclick = () => dialog.close();
const ledgerGuide = () =>
  open(
    "Model guide",
    `
  <h3>Ledgerline · FY 2027</h3>
  <p>Ledgerline is a hypothetical SaaS company. All financial data is synthetic.</p>
  <p>Each month, churn applies to opening customers. New customers join after churn. All ending customers pay the full monthly subscription. December revenue is ending monthly recurring revenue (MRR).</p>
  <h3>Try a what-if</h3><p>Set monthly churn to 4% and choose Compare. The original base stays fixed. Each scenario keeps its own edits until you reload. Reset restores the selected preset.</p>
  <h3>Follow the math</h3><p>Choose a forecast value to inspect its inputs. Variable cost is a share of revenue. Margin is annual operating profit divided by annual revenue. A dash means the ratio is undefined.</p>
  <p>Expected customers stay fractional. Only displayed numbers are rounded. Your edits stay in this tab.</p>`,
  );
const selector = el<HTMLSelectElement>("#model");
// Retain each model's controls, draft text and selected statement when it leaves the DOM.
const publicViews = new Map<string, HTMLElement>();
function switchModel() {
  const id = selector.value;
  const isLedger = id === "ledger",
    zoom = id === "zoom";
  const company = isLedger ? "Ledgerline" : zoom ? "Zoom" : "HubSpot";
  el("#ledger").hidden = !isLedger;
  const host = el("#hub");
  host.hidden = isLedger;
  el(".brand span").textContent = company;
  el(".model-label span").textContent = isLedger ? "Synthetic financial model" : "Public filings";
  document.title = company + (isLedger ? " • SaaS forecast" : " • Three statements");
  el("#guide").onclick = isLedger
    ? ledgerGuide
    : () => open("Model guide", zoom ? zoomGuide : hubGuide);
  if (isLedger) {
    host.replaceChildren();
    return;
  }
  const existing = publicViews.get(id);
  if (existing) host.replaceChildren(existing);
  else {
    const view = document.createElement("div");
    view.dataset.company = id;
    host.replaceChildren(view);
    mountPublicModel(view, open, paintIcons, zoom);
    publicViews.set(id, view);
  }
}
selector.onchange = switchModel;
switchModel();
select("Base");
new ResizeObserver(draw).observe(el("#chart"));
el("#compare").onclick = () =>
  open(
    "Scenario comparison",
    compare(current(), original, active === "Base" ? "Working case" : active),
    true,
  );
function trace(id: string) {
  open("Formula inspector", inspect(current(), id));
  for (const button of dialog.querySelectorAll<HTMLButtonElement>("button[data-ref]")) {
    button.onclick = () => {
      if (button.dataset.ref) trace(button.dataset.ref);
    };
  }
  el("#close").focus();
}
el("#grid").onclick = (e) => {
  if (e.target instanceof HTMLButtonElement) trace(e.target.id);
};
