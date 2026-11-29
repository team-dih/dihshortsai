import { expect, test } from "@playwright/test";
import { templates } from "../src/lib/templates";

test("background library uses stills, previews on demand, and accepts drops", async ({ page }) => {
  const project = templates["fake-text"].createProject();
  await page.goto("/");
  await page.evaluate(project => localStorage.setItem("shorts-studio-projects", JSON.stringify({
    version: 0, state: { projects: [{ templateId: "fake-text", project }] },
  })), project);
  await page.goto(`/editor/${project.id}`);
  await page.getByRole("button", { name: "Background", exact: true }).click();
  const library = page.getByRole("region", { name: "Background library" });
  const clip = library.getByRole("button", { name: "bg1.mp4", exact: true });
  await expect(clip.locator("img")).toHaveJSProperty("complete", true);
  expect(await clip.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(library.locator("video")).toHaveCount(0);
  await clip.hover();
  await library.getByRole("button", { name: "Play preview of bg1.mp4" }).click();
  await expect(library.locator("video")).toHaveJSProperty("paused", false);
  await library.getByRole("button", { name: "Pause preview of bg1.mp4" }).click();
  await expect(library.locator("video")).toHaveCount(0);
  await clip.click();
  await expect(clip).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Crop", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Crop background video" });
  await expect(dialog.getByRole("button", { name: "Use background" })).toBeEnabled();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Remove background" }).click();
  await expect(clip).toHaveAttribute("aria-pressed", "false");

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await chooser;

  const dataTransfer = await page.evaluateHandle(async () => {
    const video = await fetch("/backgrounds/bg1.mp4").then(response => response.blob());
    const files = new DataTransfer();
    files.items.add(new File([video], "upload.mp4", { type: "video/mp4" }));
    return files;
  });
  await library.dispatchEvent("drop", { dataTransfer });
  await dialog.getByRole("button", { name: "Use background" }).click();
  await expect(page.getByText("upload.mp4", { exact: true })).toBeVisible();
  await expect(page.locator('[aria-labelledby="editor-section"] img[src^="blob:"]')).toBeVisible();
});
