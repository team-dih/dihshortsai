import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("creates a choice reel, saves rounds and exports an MP4", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/templates");
  await page.getByRole("button", { name: "Use Would You Rather" }).click();
  await page.getByLabel("Option A", { exact: true }).fill("Explore the ocean");
  await page.getByLabel("Option A result (%)").fill("61");
  await page.getByRole("button", { name: "Add round" }).click();
  await page.reload();
  await expect(page.getByText("Round 2", { exact: true })).toBeVisible();
  await page.getByLabel("Remove round 2").click();
  const preview = page.locator('[aria-labelledby="preview-heading"]');
  const tab = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await tab("Appearance");
  await page.getByLabel("Font", { exact: true }).selectOption("Georgia");
  await page.getByLabel("Choice text", { exact: true }).fill("#ffee11");
  await tab("Timing");
  await page.getByRole("slider", { name: "Thinking time" }).press("Home");
  await expect(page.getByText("3 s", { exact: true })).toBeVisible();
  await expect(preview.getByText("Explore the ocean")).toBeVisible();
  await expect(preview.getByText("Explore the ocean")).toHaveCSS("color", "rgb(255, 238, 17)");
  await expect(preview.getByText("OR", { exact: true })).toBeVisible();
  await preview.getByRole("button", { name: "Play video", exact: true }).click();
  await expect(preview.getByText("61%", { exact: true })).toBeVisible();
  await expect(preview.getByText("39%", { exact: true })).toBeVisible();
  await expect(preview.getByText("OR", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download", { timeout: 90000 });
  await page.getByRole("button", { name: "Generate Video" }).click();
  const result = await download;
  const mp4 = await readFile((await result.path())!);
  expect(mp4.subarray(4, 8).toString()).toBe("ftyp");
  expect(mp4.includes(Buffer.from("soun"))).toBe(true);
});

test("restores the shared narrator and saves an uploaded music track", async ({ page }) => {
  const spoken: string[] = [];
  const clip = await readFile("public/wyr/check.mp3");
  await page.route("**/api/elevenlabs", route => {
    const { action, voiceId, text } = route.request().postDataJSON();
    if (action === "restore") return route.fulfill({ json: {
      keySuffix: "1234", voices: [{ voice_id: "narrator", name: "Alex", gender: "female" }],
    } });
    if (action === "speech") {
      expect(voiceId).toBe("narrator");
      spoken.push(text);
      return route.fulfill({ contentType: "audio/mpeg", body: clip });
    }
    return route.fulfill({ json: {} });
  });
  await page.goto("/templates");
  await page.getByRole("button", { name: "Use Would You Rather" }).click();
  const tab = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await tab("Audio");
  await page.getByLabel("Upload music").setInputFiles({ name: "my-track.mp3", mimeType: "audio/mpeg", buffer: clip });
  await expect(page.getByLabel("Track", { exact: true })).toHaveValue("upload");
  await page.getByRole("slider", { name: "Music volume" }).press("ArrowLeft");
  await tab("Choose voice");
  await tab("Alex");
  await tab("Generate narration");
  await expect(page.getByText("1 of 1 rounds ready")).toBeVisible();
  expect(spoken).toEqual(["Option A: Be able to fly. Or option B: Be invisible."]);
  await page.reload();
  await tab("Audio");
  await expect(page.getByLabel("Track", { exact: true })).toHaveValue("upload");
  await expect(page.getByRole("slider", { name: "Music volume" })).toHaveAttribute("aria-valuetext", "19%");
  await expect(page.getByText("1 of 1 rounds ready")).toBeVisible();
  await tab("Generate narration");
  await expect(page.getByRole("button", { name: "Generate narration" })).toBeEnabled();
  expect(spoken).toHaveLength(1);
  await tab("Rounds");
  await page.getByLabel("Option B", { exact: true }).fill("See the future");
  await tab("Audio");
  await expect(page.getByText("0 of 1 rounds ready")).toBeVisible();
});

