import { expect, test } from "@playwright/test";
import { pathToFileURL } from "node:url";

const label = "Financial Modeling Lab · Synthetic financial model";

for (const [width, height] of [[320, 640], [390, 844], [741, 900], [1440, 1040]]) {
  test(`model label is fully visible above the forecast at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const header = page.getByRole("banner");
    const notice = header.getByText(label, { exact: true });
    await expect(notice).toBeVisible();
    await expect(notice).toBeInViewport({ ratio: 1 });
    const bottom = await notice.evaluate((el) => el.getBoundingClientRect().bottom);
    const title = page.getByRole("heading", { name: "SaaS forecast" });
    expect(bottom).toBeLessThanOrEqual(await title.evaluate((el) => el.getBoundingClientRect().top));
    await expect(page.locator("footer")).not.toContainText("Synthetic financial model");
    await header.screenshot({ path: info.outputPath("header.png") });

    await header.getByRole("button", { name: "Model guide" }).click();
    await expect(page.getByRole("dialog", { name: "Model guide" })).toBeVisible();
  });
}

test("the standalone Pages build shows the model label without a network", async ({ page, context }) => {
  await context.setOffline(true);
  await page.goto(pathToFileURL("dist/Ledgerline.html").href);
  await expect(page.getByRole("banner").getByText(label, { exact: true })).toBeInViewport({ ratio: 1 });
});
