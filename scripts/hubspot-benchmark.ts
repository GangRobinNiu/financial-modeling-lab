import { statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { defaults, HubForecast } from "../src/hubspot/model.ts";

import { defaults as zoomDefaults, ZoomForecast } from "../src/zoom/model.ts";
const zoom = process.argv.includes("--zoom");
function stats(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  const ms = (p: number) => Number(sorted[Math.ceil(sorted.length * p) - 1].toFixed(3));
  return { n: sorted.length, medianMs: ms(0.5), p95Ms: ms(0.95) };
}
const file = "dist/Ledgerline.html";
const g = zoom ? new ZoomForecast() : new HubForecast(),
  times: number[] = [];
for (let i = 0; i < 220; i++) {
  const draft = { ...(zoom ? zoomDefaults : defaults), churn: i % 2 ? "10" : "20" };
  const start = performance.now();
  g.update(draft);
  if (i >= 20) times.push(performance.now() - start);
}
const chrome =
  process.platform === "win32" &&
  [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA].some(
    (p) => p && existsSync(join(p, "Google/Chrome/Application/chrome.exe")),
  );
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || (chrome ? "chrome" : undefined),
});
try {
  const startup: number[] = [],
    model: number[] = [];
  for (let i = 0; i < 10; i++) {
    const page = await browser.newPage({ offline: true });
    await page.goto(pathToFileURL(file).href);
    const values = await page.evaluate(
      async (company: string) => {
        const ready = () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          );
        await document.fonts.ready;
        await ready();
        const start = performance.now();
        const picker = document.querySelector<HTMLSelectElement>("#model");
        if (!picker || !document.querySelector("#summary strong"))
          throw new Error("Missing initial forecast");
        picker.value = company;
        picker.dispatchEvent(new Event("change"));
        await ready();
        if (!document.querySelector(`[data-company="${company}"] #hub-table td`))
          throw new Error("Missing forecast");
        return [start, performance.now() - start];
      },
      zoom ? "zoom" : "hub",
    );
    startup.push(values[0]);
    model.push(values[1]);
    await page.close();
  }
  console.log({
    company: zoom ? "Zoom" : "HubSpot",
    node: process.version,
    browser: browser.version(),
    bytes: statSync(file).size,
    initialLoad: stats(startup),
    firstSwitch: stats(model),
    recalculation: stats(times),
    cells: Object.keys(g.notes).length,
    recalculated: g.recalculated,
  });
} finally {
  await browser.close();
}
