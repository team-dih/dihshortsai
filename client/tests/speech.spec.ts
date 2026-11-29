import { expect, test } from "@playwright/test";
import { templates } from "../src/lib/templates";

function oneSecondWav() {
  const wav = Buffer.alloc(44 + 16000);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(16000, 40);
  return wav;
}

test("batch generation reuses unchanged clips and retries only missing audio", async ({ page }) => {
  const project = templates["fake-text"].createProject();
  project.participants[0].voiceId = "carly";
  project.messages = ["First", "Second", ""].map((text, i) => ({ id: String(i), senderId: "incomming", text }));
  await page.goto("/");
  await page.evaluate(project => localStorage.setItem("shorts-studio-projects", JSON.stringify({
    version: 0, state: { projects: [{ templateId: "fake-text", project }] },
  })), project);
  const requests: string[] = [];
  await page.route("**/api/speech", route => {
    requests.push(route.request().postDataJSON().text);
    if (requests.length === 1) return route.fulfill({ status: 429, json: { error: "Try again later." } });
    return route.fulfill({ contentType: "audio/wav", body: oneSecondWav() });
  });
  await page.goto(`/editor/${project.id}`);
  await expect(page.getByText("Speechify is deprecated", { exact: true })).toBeVisible();
  const generate = page.getByRole("button", { name: "Generate Audio", exact: true });
  await generate.click();
  await expect(page.getByRole("alert").filter({ hasText: "Try again later." })).toBeVisible();
  await generate.click();
  await expect(generate).toBeDisabled();
  await page.getByRole("textbox", { name: "Message 2", exact: true }).fill("Edited");
  await generate.click();
  await expect(generate).toBeDisabled();
  expect(requests).toEqual(["First", "Second", "First", "Edited"]);
  await page.getByRole("button", { name: "Participants", exact: true }).click();
  await page.getByRole("button", { name: "Voice settings", exact: true }).click();
  const speed = page.getByRole("slider", { name: "Speaking speed" });
  const pitch = page.getByRole("slider", { name: "Pitch", exact: true });
  const volume = page.getByRole("slider", { name: "Volume", exact: true });
  await expect(speed).toHaveAttribute("aria-valuetext", "Very fast");
  await expect(pitch).toHaveAttribute("aria-valuetext", "High");
  await expect(volume).toHaveAttribute("aria-valuetext", "Normal");
  await speed.press("ArrowLeft");
  await expect(speed).toHaveAttribute("aria-valuetext", "Fast");
  await pitch.press("ArrowLeft");
  await volume.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Audio", exact: true }).click();
  await expect(speed).toHaveCount(0);
  await expect(page.getByText(/2 clips need new audio/)).toBeVisible();
  await page.reload();
  const request = page.waitForRequest(req => req.url().endsWith("/api/speech"));
  await generate.click();
  expect((await request).postDataJSON().settings).toEqual({ rate: "fast", pitch: "medium", volume: "soft" });
  await expect(generate).toBeDisabled();
  expect(requests.slice(4)).toEqual(["First", "Edited"]);
});

test("participant voices, explicit generation, stale responses and persistent cache", async ({ page }) => {
  const project = templates["fake-text"].createProject();
  await page.goto("/");
  await page.evaluate(project => localStorage.setItem("shorts-studio-projects", JSON.stringify({
    version: 0, state: { projects: [{ templateId: "fake-text", project }] },
  })), project);
  let calls = 0;
  let rejectNext = false;
  let release: (() => void) | undefined;
  await page.route("**/api/speech", async route => {
    calls++;
    const { voiceId, text } = route.request().postDataJSON();
    expect(voiceId).toEqual(text === "Other voice" ? "chase" : "carly");
    if (text === "Pending") await new Promise<void>(resolve => { release = resolve; });
    if (rejectNext) {
      rejectNext = false;
      return route.fulfill({ status: 429, json: { error: "Try again later." } });
    }
    await route.fulfill({ contentType: "audio/wav", body: oneSecondWav() });
  });
  await page.goto(`/editor/${project.id}`);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Participants").click();
  await button("Choose voice").first().click();
  const dialog = page.getByRole("dialog", { name: "Choose a voice" });
  const tabList = dialog.getByRole("tablist", { name: "Voice group" });
  const panel = dialog.getByRole("tabpanel");
  await expect(tabList).toHaveCSS("height", "32px");
  const tabsBounds = await tabList.boundingBox();
  const panelBounds = await panel.boundingBox();
  expect(tabsBounds!.y + tabsBounds!.height).toBeLessThanOrEqual(panelBounds!.y);
  await expect(panel.getByRole("button", { name: /^Preview / })).toHaveCount(3);
  await button("Carly").click();
  await button("Choose voice").click();
  await page.getByRole("tab", { name: "Male", exact: true }).click();
  await expect(panel.getByRole("button", { name: /^Preview / })).toHaveCount(4);
  const voiceSearch = dialog.getByRole("searchbox", { name: "Search voices" });
  await voiceSearch.fill("no matching voice");
  await expect(dialog.getByText("No matching voices.")).toBeVisible();
  await voiceSearch.fill("chase");
  await expect(dialog.getByRole("button", { name: /^Preview / })).toHaveCount(1);
  await button("Chase").click();
  await page.getByRole("button", { name: /^Chase Speechify/ }).click();
  await expect(page.getByRole("tab", { name: "Male", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await button("Voice settings").first().click();
  await expect(page.getByRole("slider", { name: "Speaking speed" })).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Conversation").click();
  await button("Add message").click();
  const text = page.getByRole("textbox", { name: "Message 1", exact: true });
  const generate = button("Generate audio");
  const player = page.locator('audio[aria-label="Generated message audio"]');
  await text.fill("Hello");
  expect(calls).toBe(0);
  rejectNext = true;
  await generate.click();
  await expect(page.getByRole("alert").filter({ hasText: "Try again later" })).toBeVisible();
  await generate.click();
  await expect(player).toHaveAttribute("src", /^blob:/);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("shorts-studio-projects")!).state.projects[0].project.messages[0].audio);
  const first = await saved();
  expect(first.durationSeconds).toBeCloseTo(1, 3);
  expect(first.assetId).toMatch(/^[a-f0-9]{64}$/);
  await page.reload();
  await expect(player).toHaveAttribute("src", /^blob:/);
  await player.evaluate(el => { (el as HTMLAudioElement).muted = true; });
  await button("Play audio").click();
  await expect(button("Pause audio")).toBeVisible();
  await button("Pause audio").click();
  await expect(page.getByText("1.0 s", { exact: true })).toBeVisible();
  expect(calls).toBe(2);
  await text.fill("Pending");
  await generate.click();
  await expect.poll(() => Boolean(release)).toBe(true);
  await text.fill("Hello");
  release!();
  await generate.click();
  await expect(player).toHaveAttribute("src", /^blob:/);
  expect(await saved()).toEqual(first);
  expect(calls).toBe(3);
  await button("Participants").click();
  await page.getByRole("button", { name: /^Carly Speechify/ }).click();
  await button("Lisa").click();
  await button("Conversation").click();
  await expect(generate).toBeEnabled();
  expect(await saved()).toBeUndefined();
  await text.fill("Other voice");
  await page.getByRole("button", { name: /^Sender for message 1:/ }).click();
  await page.getByRole("menuitemradio", { name: "Participant 2" }).click();
  await generate.click();
  await expect(player).toHaveAttribute("src", /^blob:/);
  expect(calls).toBe(4);
  const previousClip = await saved();
  await button("Regenerate audio").click();
  await expect.poll(async () => (await saved())?.assetId).not.toBe(previousClip.assetId);
  await expect(button("Play audio")).toBeVisible();
  expect(calls).toBe(5);
});

