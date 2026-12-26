import { test, expect, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";

const picker = (p: Page) => p.getByRole("combobox", { name: "Model", exact: true });
const choose = (p: Page, label: string) => picker(p).selectOption({ label });
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
const cell = (p: Page, id: string) => p.locator(`table button[data-cell="${id}"]`);
const zoom = "Zoom — Public filings";

for (const width of [1440, 390, 320]) {
  test(`Zoom FY 2027 and FY 2028 forecasts at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width > 500 ? 1040 : 844 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "SaaS forecast" })).toBeVisible();
    await expect(picker(page).locator("option")).toHaveText(
      ["Ledgerline — Synthetic SaaS", "HubSpot — Public filings", zoom],
      { timeout: 1800 },
    );
    await choose(page, zoom);
    await expect(page.getByRole("heading", { name: "Zoom forecast FY 2027–2028" })).toBeVisible();
    await expect(page.getByText(/Latest filing Nov 24, 2026/)).toBeVisible();
    const quarterPicker = page.getByLabel("View quarter");
    await expect(quarterPicker).toHaveValue("2027Q4");
    const effective = page.getByLabel("Effective from");
    await expect(effective).toHaveValue("2027Q4");
    await expect(effective.locator("option")).toHaveText([
      "Q4 FY2027",
      "Q1 FY2028",
      "Q2 FY2028",
      "Q3 FY2028",
      "Q4 FY2028",
    ]);
    const view = page.locator('[data-company="zoom"]');
    await expect(view).toContainText("Feb 1, 2026 – Jan 31, 2027");
    await expect(view).toContainText("Q1–Q3 reported · Q4 forecast");
    await expect(view).toContainText("Feb 1, 2027 – Jan 31, 2028");
    await expect(view).not.toContainText(/Calendar|Nov–Dec|2026 estimate|5 periods/i);
    await expect(view.getByRole("status")).toContainText("Reconciled · 5 quarters");
    await expect(page.locator("main:visible thead button")).toHaveText([
      "Q4 FY2025Jan 2025Actual",
      "Q1 FY2026Apr 2025Actual",
      "Q2 FY2026Jul 2025Actual",
      "Q3 FY2026Oct 2025Actual",
      "Q4 FY2026Jan 2026Actual",
      "Q1 FY2027Apr 2026Actual",
      "Q2 FY2027Jul 2026Actual",
      "Q3 FY2027Oct 2026Actual",
      "Q4 FY2027Jan 2027Forecast",
      "Q1 FY2028Apr 2027Forecast",
      "Q2 FY2028Jul 2027Forecast",
      "Q3 FY2028Oct 2027Forecast",
      "Q4 FY2028Jan 2028Forecast",
    ]);
    await expect(cell(page, "2026-10.revenue")).toHaveText("1,290,638");
    await expect(cell(page, "2025-01.revenue")).toHaveText("1,184,138");
    await expect(page.getByLabel("Online monthly churn")).toHaveValue("2.8");
    const annual = page.getByRole("button", { name: /FY 2027 revenue/ });
    const prior = page.getByRole("button", { name: /FY 2026 actual/ });
    const next = page.getByRole("button", { name: /FY 2028 revenue/ });
    await expect(next).toContainText("$5.371B");
    await expect(next).toContainText("+5.2%");
    await expect(cell(page, "2028Q1.revenue")).toHaveText("1,318,544");
    await expect(cell(page, "2028Q4.revenue")).toHaveText("1,363,954");
    await expect(annual).toContainText("$5.108B");
    await expect(prior).toContainText("$4.869B");
    await expect(view).toContainText("+4.9%");
    await expect(cell(page, "2027Q4.revenue")).toHaveText("1,301,264");
    await page.evaluate(() => document.fonts.ready);
    expect(await view.locator("h1 span").evaluate((el) => el.getClientRects().length)).toBe(1);
    const fits = async () =>
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
    await fits();
    const edges = await page
      .locator("main:visible thead th")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(edges[8].left).toBeGreaterThanOrEqual(edges[0].right - 1);
    if (width < 420) {
      expect(Math.abs(edges[8].left - edges[0].right)).toBeLessThanOrEqual(1);
      expect(edges[7].right).toBeLessThanOrEqual(edges[0].right + 1);
    }
    expect(edges[9].right).toBeLessThanOrEqual(
      await page
        .locator("main:visible [role=region].scroll")
        .evaluate((el) => el.getBoundingClientRect().right + 1),
    );
    if (width < 420) {
      await quarterPicker.selectOption("2028Q4");
      // When the scrollbar disappears the table gets wider. Keep the last column fully visible.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: width + 12, height });
      const rightGap = () =>
        view
          .locator("#hub-scroll")
          .evaluate((scroll) =>
            Math.abs(scroll.scrollWidth - scroll.clientWidth - scroll.scrollLeft),
          );
      await expect.poll(rightGap, { timeout: 1500 }).toBeLessThanOrEqual(1);
      await page.setViewportSize({ width, height });
      await expect.poll(rightGap, { timeout: 1500 }).toBeLessThanOrEqual(1);
      await quarterPicker.selectOption("2027Q4");
    }
    await page.screenshot({ path: info.outputPath("zoom.png"), fullPage: true });
    if (width < 420) await page.setViewportSize({ width, height: 844 });
    const dialog = page.getByRole("dialog");
    await next.click();
    await expect(dialog.locator(".hub-trail")).toContainText("FY 2028 · Scenario");
    await expect(dialog.getByLabel("Quarter comparison")).toBeVisible();
    await expect(dialog.locator(".source")).toHaveText([
      /Q1 FY2028.*1,318,544,289/,
      /Q2 FY2028.*1,336,495,689/,
      /Q3 FY2028.*1,352,433,789/,
      /Q4 FY2028.*1,363,953,579/,
    ]);
    await dialog.locator(".source").last().click();
    await dialog.getByRole("button", { name: /Online revenue proxy/ }).click();
    await expect(dialog.locator(".source")).toHaveText([/Nov 2027/, /Dec 2027/, /Jan 2028/]);
    await page.keyboard.press("Escape");
    await prior.click();
    await expect(dialog).toContainText("$4,868,769,000.00");
    await expect(dialog.locator(".hub-trail")).toContainText("FY 2026");
    await expect(dialog.locator(".hub-trail")).not.toContainText("Q4");
    await expect(dialog).not.toContainText(/Estimate|Scenario/);
    await expect(dialog.getByRole("link")).toHaveAttribute("href", /zm-20260131.htm/);
    await page.keyboard.press("Escape");
    await annual.click();
    await expect(dialog.locator(".source")).toHaveCount(2);
    await expect(dialog.locator(".source")).toHaveText([
      /Q3 FY2027.*3,806,861,000/,
      /Q4 FY2027.*1,301,263,989/,
    ]);
    await dialog.locator(".source").first().click();
    await expect(dialog).toContainText("Nine months");
    await expect(dialog.getByRole("link")).toHaveAttribute("href", /zm-20261031.htm/);
    await page.keyboard.press("Escape");
    await cell(page, "2026-10.revenue").click();
    await expect(dialog).toContainText("Zoom Communications");
    await expect(dialog.getByRole("link")).toHaveAttribute(
      "href",
      /000158552126000173\/zm-20261031.htm/,
    );
    await expect(dialog).not.toContainText("Estimate");
    await page.keyboard.press("Escape");
    await cell(page, "2026-01.revenue").click();
    await expect(dialog).toContainText("nine months");
    await page.keyboard.press("Escape");
    const base = await annual.innerText();
    const futureBase = await next.innerText();
    await effective.selectOption("2028Q2");
    await button(page, "Try +5% pricing").click();
    await expect(quarterPicker).toHaveValue("2028Q2");
    await expect(annual).toHaveText(base, { useInnerText: true });
    await expect(cell(page, "2028Q1.revenue")).toHaveText("1,318,544");
    await expect(cell(page, "2028Q2.revenue")).not.toHaveText("1,336,496");
    await expect(next).not.toHaveText(futureBase, { useInnerText: true });
    await quarterPicker.selectOption("2028Q4");
    await expect(view.getByLabel("Quarter summary")).toContainText("vs base");
    const lastVisible = () =>
      view.locator("#hub-scroll").evaluate((scroll) => {
        const selected = scroll.querySelector("thead .hub-focus");
        if (!selected) throw new Error("Selected quarter header missing");
        return Math.abs(
          selected.getBoundingClientRect().right - scroll.getBoundingClientRect().right,
        );
      });
    await expect.poll(lastVisible).toBeLessThanOrEqual(1);
    if (width < 420) {
      await page.setViewportSize({
        width,
        height: await page.evaluate(() => document.documentElement.scrollHeight),
      });
      await expect.poll(lastVisible).toBeLessThanOrEqual(1);
    }
    await page.screenshot({ path: info.outputPath("fy28.png"), fullPage: true });
    if (width < 420) await page.setViewportSize({ width, height: 844 });
    await button(page, "Compare scenarios").click();
    await expect(dialog.locator('[data-case="2028Q4.revenue"]')).toHaveText(
      await cell(page, "2028Q4.revenue").innerText(),
    );
    await dialog.locator('[data-case="2028Q4.revenue"]').click();
    await expect(dialog.locator(".hub-trail")).toContainText("Q4 FY2028 · Jan 2028 · Scenario");
    await expect(dialog.getByLabel("Quarter comparison")).toBeVisible();
    await page.keyboard.press("Escape");
    await button(page, "Reset scenario").click();
    await expect(effective).toHaveValue("2027Q4");
    await expect(next).toHaveText(futureBase, { useInnerText: true });
    await quarterPicker.selectOption("2026-10");
    await expect(view.getByLabel("Quarter summary")).toContainText("Q3 FY2027 · Actual");
    await button(page, "Try +5% pricing").click();
    await expect(quarterPicker).toHaveValue("2027Q4");
    await expect(annual).not.toHaveText(base, { useInnerText: true });
    await expect(next).not.toHaveText(futureBase, { useInnerText: true });
    await expect(cell(page, "2026-10.revenue")).toHaveText("1,290,638");
    await button(page, "Compare scenarios").click();
    await expect(dialog).toContainText("Q4 FY2027");
    await expect(dialog).not.toContainText(/Q[1-3] FY2027|2027Q[1-3]/);
    await dialog.locator('[data-case="2027Q4.customers"]').click();
    await expect(dialog.locator(".detail strong")).toContainText("Enterprise units", {
      timeout: 1200,
    });
    await expect(dialog).not.toContainText(/\d customers/);
    await page.keyboard.press("Escape");
    await button(page, "Balance sheet").click();
    await expect(cell(page, "2026-10.assets")).toHaveText("13,556,184");
    await cell(page, "2027Q4.cash").press("Enter");
    await dialog.getByRole("button", { name: /Closing cash incl/ }).click();
    await expect(dialog).toContainText("Operating cash flow");
    await page.keyboard.press("Escape");
    await button(page, "Cash flow").click();
    await expect(cell(page, "2026-10.ocf")).toHaveText("587,885");
    await cell(page, "2028Q1.opening").click();
    await expect(dialog.locator(".source")).toContainText("Q4 FY2027 · Jan 2027");
    await page.keyboard.press("Escape");
    await cell(page, "2027Q4.opening").click();
    await dialog.getByRole("button", { name: /Closing cash incl/ }).click();
    await expect(dialog).toContainText("Q3 FY2027");
    await expect(dialog).toContainText("$921,010,000.00");
    await expect(dialog.getByRole("link")).toHaveAttribute("href", /zm-20261031.htm/);
    await expect(dialog).not.toContainText(/Estimate|Scenario/);
    await dialog.screenshot({ path: info.outputPath("zoom-trace.png") });
    await page.keyboard.press("Escape");
    await button(page, "Model guide").click();
    await expect(dialog).toContainText("January 31");
    await expect(dialog).toContainText("February 1, 2026");
    await expect(dialog).toContainText("January 31, 2028");
    await expect(dialog).not.toContainText(/HubSpot|Calendar 2027|Nov–Dec/);
    await page.keyboard.press("Escape");
    await fits();
  });
}
test("offline drafts are independent across all three companies", async ({ page, context }) => {
  await context.setOffline(true);
  const external: string[] = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) external.push(r.url());
  });
  await page.goto(pathToFileURL("dist/Ledgerline.html").href);
  await page.getByLabel("Monthly churn", { exact: true }).fill("4");
  await choose(page, "HubSpot — Public filings");
  await page.getByLabel("Churn at renewal").fill("18");
  await choose(page, zoom);
  const churn = page.getByLabel("Online monthly churn"),
    last = cell(page, "2028Q4.revenue");
  await page.getByLabel("Effective from").selectOption("2028Q1");
  const base = await last.innerText(),
    first = await cell(page, "2026-04.revenue").innerText();
  await churn.fill("4.5");
  const changed = await last.innerText();
  expect(changed).not.toBe(base);
  await expect(cell(page, "2026-04.revenue")).toHaveText(first);
  await expect(cell(page, "2027Q4.revenue")).toHaveText("1,301,264");
  await churn.fill("120");
  await expect(churn).toHaveAttribute("aria-invalid", "true");
  await expect(last).toHaveText(changed);
  await churn.fill("4.5");
  await button(page, "Compare scenarios").click();
  await expect(page.getByRole("dialog")).toContainText(changed);
  await page.keyboard.press("Escape");
  await choose(page, "Ledgerline — Synthetic SaaS");
  await expect(page.getByLabel("Monthly churn", { exact: true })).toHaveValue("4");
  await choose(page, zoom);
  await expect(churn).toHaveValue("4.5");
  await expect(page.getByLabel("Effective from")).toHaveValue("2028Q1");
  await button(page, "Reset scenario").click();
  await expect(last).toHaveText(base);
  await page.getByLabel("Annual upfront").fill("100");
  await expect(last).toHaveText(base);
  await button(page, "Billing example").click();
  await expect(page.getByRole("dialog")).toContainText("$900");
  await expect(page.getByRole("dialog")).toContainText("November through October");
  await expect(page.getByRole("dialog")).not.toContainText("HubSpot");
  await page.keyboard.press("Escape");
  await choose(page, "HubSpot — Public filings");
  await expect(page.getByLabel("Churn at renewal")).toHaveValue("18");
  expect(external).toEqual([]);
});
