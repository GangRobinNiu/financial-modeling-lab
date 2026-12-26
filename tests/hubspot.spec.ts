import { test, expect, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";

const select = (page: Page) => page.getByRole("combobox", { name: "Model", exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
async function showHub(page: Page) {
  await expect(select(page)).toBeVisible({ timeout: 1500 });
  await select(page).selectOption({ label: "HubSpot — Public filings" });
  await expect(page.getByRole("heading", { name: "HubSpot forecast" })).toBeVisible();
  await expect(page.locator("#hub")).toContainText("Nov 4, 2026");
}
const value = (page: Page, id: string) => page.locator(`#hub-table [data-cell="${id}"]`);

for (const width of [1440, 390, 320]) {
  test(`quarterly statements fit and trace filing and cash at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: width > 500 ? 1040 : 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "SaaS forecast" })).toBeVisible();
    await showHub(page);
    await page.evaluate(() => document.fonts.ready);
    const fits = async () =>
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
    await fits();
    await expect(select(page)).toBeInViewport({ ratio: 1 });
    await expect(page.locator("#hub-table thead th")).toHaveCount(14);
    const headers = page.locator("#hub-table thead button");
    await expect(headers).toHaveText([
      "Q4 2024Actual",
      "Q1 2025Actual",
      "Q2 2025Actual",
      "Q3 2025Actual",
      "Q4 2025Actual",
      "Q1 2026Actual",
      "Q2 2026Actual",
      "Q3 2026Actual",
      "Q4 2026Estimate",
      "Q1 2027Forecast",
      "Q2 2027Forecast",
      "Q3 2027Forecast",
      "Q4 2027Forecast",
    ]);
    await expect(page.getByLabel("View quarter")).toHaveValue("2027Q1");
    await expect(page.getByLabel("Effective from").locator("option")).toHaveCount(4);
    await expect(value(page, "2026Q3.revenue")).toHaveText("947,565");
    await expect(page.locator("#hub-table thead")).toContainText("Actual");
    await expect(page.locator("#hub-table thead")).toContainText("Forecast");
    await expect(value(page, "2025Q4.revenue")).toHaveText("846,746");
    await page.screenshot({ path: info.outputPath("forecast.png"), fullPage: true });
    const centers = await page.locator("#hub .actions select, #hub-compare").evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return rect.top + rect.height / 2;
      }),
    );
    expect(Math.abs(centers[0] - centers[1])).toBeLessThan(2);
    const edges = await page.locator("#hub-table thead th").evaluateAll((cells) =>
      cells.map((el) => {
        const { left, right } = el.getBoundingClientRect();
        return { left, right };
      }),
    );
    expect(edges[9].left).toBeGreaterThanOrEqual(edges[0].right - 1);
    expect(edges[10].right).toBeLessThanOrEqual(
      await page.locator("#hub-scroll").evaluate((el) => el.getBoundingClientRect().right + 1),
    );
    const dialog = page.getByRole("dialog");
    await value(page, "2026Q3.revenue").click();
    await expect(dialog).toContainText("Reported");
    await expect(dialog).toContainText("2026-11-04");
    await expect(dialog.getByRole("link")).toHaveAttribute(
      "href",
      /000119312526447363\/hubs-20260930.htm/,
    );
    await page.keyboard.press("Escape");
    const estimate = await value(page, "2026Q4.revenue").innerText();
    const annual = page.getByRole("button", { name: /FY 2027 revenue/ });
    const base = await annual.innerText();
    await button(page, "Try +5% pricing").click();
    await expect(annual).not.toHaveText(base);
    await expect(value(page, "2026Q4.revenue")).toHaveText(estimate);
    await annual.click();
    await expect(dialog).toContainText("2027Q4");
    await page.keyboard.press("Escape");
    await button(page, "Reset scenario").click();
    await expect(annual).toHaveText(base);
    await value(page, "2026Q4.revenue").click();
    await expect(dialog).toContainText("Estimate");
    await expect(dialog.getByRole("group", { name: "Quarter comparison" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await value(page, "2025Q4.revenue").click();
    await expect(dialog).toContainText("Full year less");
    await dialog.getByRole("button", { name: /Revenue.*2025Q4/ }).click();
    await expect(dialog).toContainText("3,131,266");
    await expect(dialog.getByRole("link")).toHaveAttribute(
      "href",
      /000119312526046646\/hubs-20251231.htm/,
    );
    await page.keyboard.press("Escape");
    const quarter = page.getByLabel("View quarter");
    await quarter.selectOption("2027Q3");
    await button(page, "Balance sheet").click();
    await expect(quarter).toHaveValue("2027Q3");
    await value(page, "2027Q3.cash").focus();
    await page.keyboard.press("Enter");
    await dialog.getByRole("button", { name: /Closing cash incl/ }).click();
    await expect(dialog).toContainText("Operating cash flow");
    await dialog.screenshot({ path: info.outputPath("trace.png") });
    await button(page, "Back").click();
    await expect(dialog).toContainText("Restricted cash");
    await page.keyboard.press("Escape");
    await button(page, "Cash flow").click();
    await expect(value(page, "2025Q4.closing")).toHaveText("884,945");
    await expect(quarter).toHaveValue("2027Q3");
    await expect(value(page, "2026Q3.closing")).toHaveText("1,124,045");
    await value(page, "2027Q1.opening").click();
    await dialog.getByRole("button", { name: /Closing cash.*2026Q4/ }).click();
    await expect(dialog).toContainText("Estimate");
    await dialog.getByRole("button", { name: /Opening cash/ }).click();
    await dialog.getByRole("button", { name: /Closing cash.*2026Q3/ }).click();
    await expect(dialog).toContainText("Reported");
    await page.keyboard.press("Escape");
    await fits();
    await button(page, "Billing example").click();
    await expect(dialog).toContainText("$900");
    await expect(dialog).toContainText("$1,200");
    await fits();
  });
}

for (const offline of [false, true]) {
  test(`drafts, comparison, invalid changes and reset ${offline ? "offline" : "online"}`, async ({
    page,
    context,
  }, info) => {
    const requests: string[] = [];
    if (offline) {
      await context.setOffline(true);
      await page.setViewportSize({ width: 390, height: 844 });
    }
    page.on("request", (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith("http://127.0.0.1:4191/"))
        requests.push(r.url());
    });
    await page.goto(offline ? pathToFileURL("dist/Ledgerline.html").href : "/");
    await page.getByLabel("Monthly churn").fill("4");
    await showHub(page);
    const churn = page.getByLabel("Churn at renewal");
    const revenue = value(page, "2027Q4.revenue"),
      first = value(page, "2027Q1.revenue");
    const base = await revenue.innerText(),
      q1 = await first.innerText();
    await page.getByLabel("Effective from").selectOption("2027Q2");
    await churn.fill("25");
    await expect(revenue).not.toHaveText(base);
    await expect(first).toHaveText(q1);
    const changed = await revenue.innerText();
    await churn.fill("101");
    await expect(churn).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#hub [role=alert]")).toContainText("0 to 100");
    await expect(revenue).toHaveText(changed);
    await churn.fill("25");
    await button(page, "Compare quarters").click();
    const dialog = page.getByRole("dialog");
    for (const label of ["Base", "Scenario", "Change", "%", base, changed, "—"])
      await expect(dialog).toContainText(label);
    await dialog.screenshot({ path: info.outputPath("comparison.png") });
    await page.keyboard.press("Escape");
    await select(page).selectOption({ label: "Ledgerline — Synthetic SaaS" });
    await expect(page.getByLabel("Monthly churn")).toHaveValue("4");
    await showHub(page);
    await expect(churn).toHaveValue("25");
    await button(page, "Reset scenario").click();
    await expect(revenue).toHaveText(base);
    await expect(churn).toHaveValue("10");
    await page.getByLabel("Annual upfront").fill("100");
    await expect(revenue).toHaveText(base);
    await expect(page.locator("#hub")).toContainText("Reconciled");
    await value(page, "2025Q3.revenue").click();
    await expect(dialog).toContainText("809,518");
    await dialog.getByRole("button", { name: /filed quarter/ }).click();
    await expect(dialog.getByRole("link")).toHaveAttribute("href", /hubs-20250930.htm/);
    expect(requests).toEqual([]);
  });
}

for (const width of [320, 1440]) {
  test(`inspect the change to an expense and follow its assumption at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await showHub(page);
    await page.getByLabel("Delivery cost change").fill("10");
    await value(page, "2027Q1.cost").click();
    const dialog = page.getByRole("dialog");
    const change = dialog.getByRole("group", { name: "Quarter comparison" });
    await expect(change).toBeVisible({ timeout: 1500 });
    for (const s of ["Base", "Scenario", "Change", "+10.0%"]) await expect(change).toContainText(s);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await dialog.screenshot({ path: info.outputPath("expense.png") });
    await dialog.getByRole("button", { name: /Cost of revenue adjustment/ }).click();
    await dialog.getByRole("button", { name: /Delivery cost change/ }).click();
    await expect(dialog).toContainText("Assumed");
    await expect(dialog).toContainText("16.98%");
    await page.keyboard.press("Escape");
    await button(page, "Cash flow").click();
    await value(page, "2027Q2.fin").click();
    await expect(change).toContainText("—");
  });
}
