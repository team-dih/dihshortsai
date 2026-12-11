import { instant } from "@next/playwright";
import { expect, test, type Page } from "@playwright/test";

test.skip(process.env.EXPOSE_TESTING_API !== "1", "Requires a production build with the Next.js navigation test API.");

async function expectPlans(page: Page) {
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  for (const name of ["Creator", "Pro", "Studio"]) {
    await expect(page.getByRole("article").getByRole("heading", { name, exact: true })).toBeVisible();
  }
}

test("a direct visit includes the pricing plans in the static shell", async ({ page, baseURL }) => {
  await instant(page, async () => {
    await page.goto("/pricing");
    await expectPlans(page);
  }, { baseURL });
});

for (const entry of ["Pricing", "See pricing"]) {
  test(`Home's ${entry} link opens the prefetched plans`, async ({ page }) => {
    await page.goto("/");
    const container = entry === "Pricing" ? page.getByRole("navigation") : page.getByRole("main");
    await instant(page, async () => {
      await container.getByRole("link", { name: entry, exact: true }).click();
      await expect(page).toHaveURL(/\/pricing$/);
      await expectPlans(page);
    });
  });
}
