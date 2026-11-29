import { expect, test } from "@playwright/test";

test("floating navigation works as a rail and a mobile sheet", async ({ page }) => {
  await page.goto("/projects");
  const sidebar = page.locator('[data-slot="sidebar-inner"]');
  await expect(sidebar).toHaveCSS("border-radius", "16px");
  expect((await sidebar.boundingBox())?.x).toBe(12);
  await expect(sidebar).toHaveCSS("height", `${page.viewportSize()!.height - 24}px`);
  await sidebar.getByRole("button", { name: "Close navigation" }).click();
  const templates = sidebar.getByRole("link", { name: "Templates" });
  await templates.hover();
  await expect(page.locator('[data-slot="tooltip-content"]').filter({ hasText: "Templates" })).toBeVisible();
  await templates.click();
  await expect(page).toHaveURL(/\/templates$/);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toHaveCSS("height", "820px");
  await sheet.getByRole("link", { name: "My Projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(sheet).toBeHidden();
});
