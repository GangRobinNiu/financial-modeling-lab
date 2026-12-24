import { test, expect, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const modal = await page.locator("dialog").isVisible();
  const path = process.env.UPDATE_DOCS === "1"
    ? `docs/screenshots/${name}.png`
    : test.info().outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: !modal });
}
test("default forecast, downstream churn change and reset", async ({ page }) => {
  await page.goto("/");
  const summary = page.locator("#summary strong");
  const base = ["$1,417,668", "$414,134", "29.21%", "$132,292"];
  await expect(summary).toHaveText(base);
  await expect(page.locator("#profit0")).toHaveText("$22,400");
  const lines = () =>
    page.locator("[data-line]").evaluateAll((paths) => paths.map((p) => p.getAttribute("d")));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const before = await lines();
  expect(before).toHaveLength(2);
  await capture(page, "base");
  await page.getByLabel("Monthly churn").fill("4");
  await expect(summary).toHaveText(["$1,267,626", "$294,101", "23.20%", "$109,682"]);
  await expect(page.locator("#ending0")).toHaveText("1,010");
  await expect(page.locator("#beginning1")).toHaveText("1,010");
  await expect(page.locator("#profit0")).toHaveText("$20,800");
  await expect(page.locator("#revenue11")).toHaveText("$109,682");
  const after = await lines();
  expect(after[0]).not.toBe(before[0]);
  expect(after[1]).not.toBe(before[1]);
  await capture(page, "churn");
  await expect(page.locator("#status")).toContainText("85 of 110");
  await page.locator("#compare").click();
  const dialog = page.getByRole("dialog");
  for (const text of [
    "−$150,042.07",
    "−10.58%",
    "−$120,033.65",
    "−6.01 pp",
    "−28.98%",
    "2.00% → 4.00%",
  ])
    await expect(dialog).toContainText(text);
  await capture(page, "comparison");
  await page.keyboard.press("Escape");
  await page.locator("#reset").click();
  await expect(summary).toHaveText(base);
  await expect(page.locator("#churn")).toHaveValue("2");
  await expect(page.locator("#profit0")).toHaveText("$22,400");
  await expect.poll(lines).toEqual(before);
});
test("invalid inputs hold the last valid results and recover", async ({ page }) => {
  await page.goto("/");
  await page.locator("#churn").fill("101");
  await expect(page.locator("#error-churn")).toContainText("0 to 100");
  await expect(page.locator("#compare")).toBeDisabled();
  await expect(page.locator("#revenue0")).toHaveText("$103,000");
  await page.locator("#churn").fill("4");
  await expect(page.locator("#revenue0")).toHaveText("$101,000");
  await page.locator("#price").fill("0");
  await expect(page.locator("#summary strong").nth(2)).toHaveText("—");
  await expect(page.locator("#profit0")).toHaveText("−$60,000");
  await page.locator("#compare").click();
  await expect(page.getByRole("dialog").getByRole("row").nth(3)).toContainText("—");
  await page.keyboard.press("Escape");
  await page.locator("#churn").fill("not a number");
  await page.locator("#reset").click();
  await expect(page.locator("#profit0")).toHaveText("$22,400");
  await expect(page.locator("#compare")).toBeEnabled();
});

test("inspect across months and trace to an assumption", async ({ page }) => {
  await page.goto("/");
  await page.locator("#beginning1").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Beginning customers · Feb 2027");
  await dialog.locator("[data-ref=ending0]").click();
  await expect(dialog).toContainText("Beginning customers + New customers − Churned customers");
  await capture(page, "inspector");
  await dialog.locator("[data-ref=lost0]").click();
  await expect(dialog).toContainText("Monthly churn");
  await expect(dialog).toContainText("2.00%");
  await page.locator("#close").click();
  await expect(dialog).toBeHidden();
});
test("scenario drafts, per-scenario reset, chart modes and narrow view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#churn").fill("4");
  await page.locator("#Optimistic").click();
  await expect(page.locator("#churn")).toHaveValue("1");
  await page.locator("#adds").fill("90");
  await page.locator("#Downside").click();
  await expect(page.locator("#adds")).toHaveValue("30");
  await expect(page.locator("#ending0")).toHaveText("990");
  await page.locator("#Optimistic").click();
  await expect(page.locator("#adds")).toHaveValue("90");
  await page.locator("#reset").click();
  await expect(page.locator("#adds")).toHaveValue("70");
  await page.locator("#Base").click();
  await expect(page.locator("#churn")).toHaveValue("4");
  await page.getByLabel("Bar chart").click();
  await expect(page.locator("#chart rect")).toHaveCount(24);
  // A classic vertical scrollbar reduces the usable width of the viewport.
  const { scrollWidth, clientWidth } = await page.locator("html").evaluate((root) => ({
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
  }));
  expect(scrollWidth, "The page should fit without horizontal scrolling").toBe(clientWidth);
  await capture(page, "mobile");
});

test("standalone file works with networking disabled", async ({ page, context }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await context.setOffline(true);
  await page.goto(pathToFileURL("dist/Ledgerline.html").href);
  await expect(page.locator("#profit0")).toHaveText("$22,400");
  await page.locator("#churn").fill("4");
  await page.locator("#compare").click();
  await expect(page.getByRole("dialog")).toContainText("−$120,033.65");
  await page.keyboard.press("Escape");
  await page.locator("#reset").click();
  await expect(page.locator("#revenue0")).toHaveText("$103,000");
  expect(requests).toEqual([]);
});
