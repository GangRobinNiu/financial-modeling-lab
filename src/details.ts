import {
  type Forecast,
  drivers,
  isMoney,
  keys,
  rows,
  unit,
  type Driver,
  type Row,
} from "./model.ts";
import { format, metrics, months, summaryText } from "./format.ts";

function describe(model: Forecast, id: string) {
  const row = id.replace(/\d+$/, "") as Row;
  const driver = id as Driver;
  const input = keys.includes(driver);
  const kind = input ? unit(driver) : isMoney(id) ? "money" : "count";
  const label = input ? drivers[driver] : rows[row];
  const period = input ? "Assumption" : `${months[Number(id.slice(row.length))]} 2027`;
  const n = model.value(id);
  return {
    label,
    period,
    number: format(n, kind, kind === "count" ? 4 : 2),
    exact: n.toFixed(),
    input,
  };
}

export function inspect(model: Forecast, id: string) {
  const formula = model.rule(id);
  if (!formula) throw new Error(`Unknown formula ${id}`);
  const result = describe(model, id);
  const sources = formula.refs.map((ref) => describe(model, ref));
  const names = sources.map((s) => s.label);
  const expression =
    formula.op === "roll"
      ? `${names[0]} + ${names[1]} − ${names[2]}`
      : names.join(
          {
            multiply: " × ",
            percent: " × ",
            divide: " ÷ ",
            subtract: " − ",
            sum: " + ",
            copy: "",
            positive: "",
          }[formula.op],
        );
  return `<div class="detail"><b>${result.label} · ${result.period}</b><strong>${result.number}</strong></div>
    <div class="formula"><em>ƒx</em> ${expression}</div>
    <h3>Direct inputs</h3>
    ${sources
      .map((s, i) => {
        const content = `<span>${s.label}<small>${s.period}</small></span><b>${s.number}</b>`;
        return s.input
          ? `<div class="source">${content}</div>`
          : `<button class="source" data-ref="${formula.refs[i]}">${content}<span aria-hidden="true">›</span></button>`;
      })
      .join("")}
    <details><summary>Unrounded values</summary>
      ${[...sources, result].map((s) => `<p>${s.label}<br><code>${s.exact}</code></p>`).join("")}
    </details>`;
}

export function compare(model: Forecast, original: Forecast, name: string) {
  const base = original.summary();
  const changed = keys.filter((k) => !model.value(k).eq(original.value(k)));
  const changes = changed
    .map((k) => {
      const show = (m: Forecast) => describe(m, k).number;
      return `<li>${drivers[k]} <b>${show(original)} → ${show(model)}</b></li>`;
    })
    .join("");
  return `<p>Annual results and December MRR against the original base case.</p>
    <div class="scroll"><table><thead><tr><th>Metric</th><th>Base case</th><th>${name}</th><th>Difference</th><th>Change</th></tr></thead>
    <tbody>${model
      .summary()
      .map((n, i) => {
        const b = base[i];
        const delta = n && b ? n.minus(b) : null;
        const relative = delta && b && !b.isZero() ? delta.times(100).div(b) : null;
        const color = delta && !delta.isZero() ? (delta.isNeg() ? "negative" : "positive") : "";
        return `<tr><th>${metrics[i]}</th><td>${summaryText(b, i, true)}</td><td>${summaryText(n, i, true)}</td>
        <td class="${color}">${format(delta, i === 2 ? "points" : "money", 2, true)}</td>
        <td class="${color}">${format(relative, "percent", 2, true)}</td></tr>`;
      })
      .join("")}</tbody></table></div>
    <h3>Changed assumptions</h3>
    ${changes ? `<ul>${changes}</ul>` : "<p>These assumptions match the base case. Edit a value or switch scenarios to see the impact.</p>"}
    <p>Margin differences are in percentage points (pp). Relative change uses the original base. Differences use unrounded values. A dash indicates an undefined ratio.</p>`;
}
