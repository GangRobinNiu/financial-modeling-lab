import { type Forecast, periods } from "./model.ts";
import { format, months } from "./format.ts";

function compact(n: number) {
  return `${n < 0 ? "−" : ""}$${Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(Math.abs(n))}`;
}

export function chart(host: HTMLElement, model: Forecast, bars: boolean) {
  const width = host.clientWidth,
    height = host.clientHeight;
  if (!width || !height) return;
  const series = ["revenue", "profit"].map((key) => periods.map((i) => model.value(key + i)));
  const values = series.flat().map((n) => n.toNumber());
  const lo = Math.min(0, ...values),
    hi = Math.max(0, ...values);
  const raw = (hi - lo || 1) / 5,
    power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * power >= raw) ?? 10) * power;
  const bottom = Math.floor(lo / step),
    top = Math.ceil(hi / step) || (lo === 0 ? 5 : 0);
  const left = width < 500 ? 53 : 66,
    right = width - 18,
    base = height - 30;
  const dx = (right - left) / (bars ? 12 : 11);
  const x = (i: number) => left + (i + (bars ? 0.5 : 0)) * dx;
  const y = (n: number) => base - ((n / step - bottom) * (base - 14)) / (top - bottom);
  let svg = "";
  for (let k = bottom; k <= top; k++) {
    const pos = y(k * step);
    svg += `<text x="${left - 12}" y="${pos + 4}" text-anchor="end">${compact(k * step)}</text>
    <line x1="${left}" x2="${right}" y1="${pos}" y2="${pos}" stroke="#dfe6ec" stroke-dasharray="${k ? "4 4" : "0"}"/>`;
  }
  periods.forEach((i) => {
    if (width > 500 || i % 2 === 0)
      svg += `<text text-anchor="middle" x="${x(i)}" y="${height - 5}">${months[i]}</text>`;
  });
  series.forEach((points, j) => {
    const color = j ? "#7361d8" : "#059b87";
    const coords = points.map((n, i) => [x(i), y(n.toNumber())]);
    if (bars) {
      const w = dx * 0.31;
      svg += coords
        .map(
          ([a, b]) =>
            `<rect fill="${color}" x="${a + (j ? 1 : -w - 1)}" y="${Math.min(b, y(0))}" rx="2" width="${w}" height="${Math.abs(b - y(0))}"/>`,
        )
        .join("");
    } else {
      const path = `M${coords.map((pair) => pair.join(",")).join(" L")}`;
      svg += `<defs><linearGradient id="fill${j}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".14"/><stop offset="100%" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>
      <path fill="url(#fill${j})" d="${path} L${right},${y(0)} L${left},${y(0)} Z"/>
      <path data-line="${j}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" d="${path}"/>
      ${coords.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.6" fill="white" stroke="${color}" stroke-width="2"/>`).join("")}`;
    }
  });
  host.innerHTML = `<svg width="100%" height="100%" role="img" aria-label="Revenue and operating profit by month. Values in monthly forecast below.">${svg}</svg><div id="tip" hidden></div>`;
  const tip = host.querySelector<HTMLElement>("#tip");
  if (!tip) return;
  host.onpointermove = (e) => {
    const pos = e.clientX - host.getBoundingClientRect().left;
    const i = Math.max(0, Math.min(11, Math.round((pos - x(0)) / dx)));
    tip.hidden = false;
    tip.style.left = `${Math.max(0, Math.min(width - 205, x(i) + (i < 6 ? 10 : -210)))}px`;
    tip.innerHTML = `<b>${months[i]} 2027</b><div>Revenue <b>${format(series[0][i], "money", 2)}</b></div><div>Op. profit <b>${format(series[1][i], "money", 2)}</b></div>`;
  };
  host.onpointerleave = () => {
    tip.hidden = true;
  };
}
