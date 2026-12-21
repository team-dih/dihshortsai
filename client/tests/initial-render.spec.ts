import { expect, test, type Page } from "@playwright/test";
import { templates } from "../src/lib/templates";

test.use({ viewport: { width: 412, height: 823 } });

async function holdHydration(page: Page) {
  const gate = Promise.withResolvers<void>();
  await page.route("**/_next/static/chunks/*.js", async route => {
    await gate.promise;
    await route.continue();
  });
  return gate.resolve;
}

test("the initial showcase poster stays in place when playback starts", async ({ page }) => {
  const hydrate = await holdHydration(page);
  await page.goto("/", { waitUntil: "commit" });
  const video = page.locator('#showcase [data-center="true"] video');
  try {
    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute("poster", "/demos/faketext.webp");
    await expect(video).not.toHaveAttribute("src");
  } finally {
    hydrate();
  }
  await expect.poll(() => video.evaluate((node: HTMLVideoElement) => node.currentTime)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Next demo" }).click();
  await expect(video).toHaveAttribute("src", "/demos/wyr.mp4");
});

test("a fresh dashboard shows its introduction before hydration without moving the preview", async ({ page }) => {
  const hydrate = await holdHydration(page);
  await page.goto("/dashboard", { waitUntil: "commit" });
  const preview = page.locator('[aria-labelledby="continue"] video');
  let initialY: number;
  try {
    await expect(page.getByText(/Write a conversation, give each side/)).toBeVisible();
    await expect(preview).toHaveAttribute("preload", "none");
    await page.evaluate(() => document.fonts.ready);
    initialY = (await preview.boundingBox())!.y;
  } finally {
    hydrate();
  }
  await expect(page.getByRole("heading", { name: "Make your first short" })).toBeVisible();
  expect(Math.abs((await preview.boundingBox())!.y - initialY)).toBeLessThan(8);
});

test("a returning dashboard keeps its loading state until saved projects are ready", async ({ page }) => {
  await page.addInitScript(project => {
    localStorage.setItem("shorts-studio-projects", JSON.stringify({
      version: 0, state: { projects: [{ templateId: "fake-text", project }] },
    }));
  }, templates["fake-text"].createProject());
  const hydrate = await holdHydration(page);
  await page.goto("/dashboard", { waitUntil: "commit" });
  try {
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.getByText(/Write a conversation, give each side/)).toBeHidden();
  } finally {
    hydrate();
  }
  await expect(page.getByText("1 project", { exact: true })).toBeVisible();
});
