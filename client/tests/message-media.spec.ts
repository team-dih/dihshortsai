import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { templates } from "../src/lib/templates";
import { boomFrames, buildReelTimeline } from "../src/lib/reel-timeline";

test("boom follows only the selected message and fits at the end", () => {
  const message = { id: "1", senderId: "outgoing", text: "Hello", audio: { assetId: "a", durationSeconds: 0.5 } };
  const timeline = buildReelTimeline([message, { ...message, id: "2", vineBoom: true }], () => 100, 100, 200, 41, {}, 0, 0);
  expect(timeline.booms).toEqual([timeline.revealFrames + 30]);
  expect(timeline.durationInFrames).toBe(timeline.booms[0] + boomFrames);
});

test("connects ElevenLabs, generates speech, and exports an image reel with effect-only audio", async ({ page }) => {
  test.setTimeout(120_000);
  const project = templates["fake-text"].createProject();
  project.messages = [{ id: "m", text: "Hello", senderId: "incomming" }];
  await page.goto("/");
  await page.evaluate(project => localStorage.setItem("shorts-studio-projects", JSON.stringify({
    version: 0, state: { projects: [{ templateId: "fake-text", project }] },
  })), project);
  let creditsUsed = 2000;
  let subscriptionAllowed = true;
  const elevenLabsActions: string[] = [];
  await page.route("**/api/elevenlabs", async route => {
    const request = route.request();
    const { action, key, text } = request.postDataJSON();
    elevenLabsActions.push(action);
    if (action === "subscription") return subscriptionAllowed
      ? route.fulfill({ json: { tier: "starter", character_limit: 10000, character_count: creditsUsed, next_character_count_reset_unix: 1800000000 } })
      : route.fulfill({ status: 403 });
    if (action === "connect" || action === "restore") {
      if (action === "connect") expect(key).toBe("test-key");
      if (action === "restore" && !(await request.headerValue("cookie"))?.includes("elevenlabs_session=")) return route.fulfill({ status: 401 });
      return route.fulfill({
        ...(action === "connect" && { headers: { "Set-Cookie": "elevenlabs_session=mock-session; HttpOnly; SameSite=Strict; Path=/" } }),
        json: { keySuffix: "-key", voices: [{ name: "Test voice", voice_id: "demo" }] },
      });
    }
    if (action === "disconnect") return route.fulfill({ headers: { "Set-Cookie": "elevenlabs_session=; Max-Age=0; Path=/" }, json: {} });
    expect(action).toBe("speech");
    expect(request.postDataJSON().settings).toMatchObject({ speed: 1.01, use_speaker_boost: false });
    expect(text).toBe("Hello");
    return route.fulfill({ contentType: "audio/mpeg", body: await readFile("public/audio/vine_boom.mp3") });
  });
  await page.goto(`/editor/${project.id}`);
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(button("Add message")).toBeVisible();
  expect(elevenLabsActions).toEqual([]);
  await button("Audio").click();
  await button("Connect").click();
  await button("Connect ElevenLabs").click();
  await expect(page.getByRole("alert")).toHaveText("Enter your ElevenLabs API key.");
  const key = page.getByLabel("ElevenLabs API key", { exact: true });
  await key.fill("test-key");
  await expect(key).toHaveAttribute("type", "password");
  await button("Show API key").click();
  await expect(key).toHaveAttribute("type", "text");
  await button("Hide API key").click();
  await button("Connect ElevenLabs").click();
  await expect(button("ElevenLabs options")).toBeVisible();
  await expect(page.getByLabel("Key ending in -key")).toBeVisible();
  const integration = page.getByLabel("ElevenLabs connection");
  const creditUsage = integration.getByRole("progressbar", { name: "ElevenLabs credit usage" });
  await expect(integration.getByText("starter plan")).toBeVisible();
  await expect(integration.getByText("1 voice available")).toBeVisible();
  await expect(integration.getByText("8,000 of 10,000 subscription credits left")).toBeVisible();
  await expect(integration.locator("time")).toHaveAttribute("datetime", new Date(1800000000000).toISOString());
  await expect(creditUsage).toHaveAttribute("aria-valuenow", "2000");
  creditsUsed = 3500;
  await button("Refresh subscription credits").click();
  await expect(creditUsage).toHaveAttribute("aria-valuenow", "3500");
  subscriptionAllowed = false;
  await button("Refresh subscription credits").click();
  await expect(creditUsage).toHaveCount(0);
  await expect(integration.locator("time")).toHaveCount(0);
  await expect(integration.getByText("starter plan")).toHaveCount(0);
  await expect(button("Refresh subscription credits")).toHaveCount(0);
  await expect(integration.getByText("Connected", { exact: true })).toBeVisible();
  await expect(integration.getByText("1 voice available")).toBeVisible();
  expect(await page.evaluate(() => Object.values(localStorage).join(" ") + Object.values(sessionStorage).join(" "))).not.toContain("test-key");
  const voiceover = page.getByRole("switch", { name: "Enable voiceover" });
  await voiceover.click();
  await expect(voiceover).not.toBeChecked();
  const boomVolume = page.getByRole("slider", { name: "Vine Boom volume" });
  await boomVolume.press("ArrowLeft");
  await expect(boomVolume).toHaveAttribute("aria-valuetext", "99%");
  await button("Preview Vine Boom").click();
  await expect(button("Stop Vine Boom preview")).toBeVisible();
  await button("Reset to defaults").click();
  await expect(voiceover).toBeChecked();
  await expect(boomVolume).toHaveAttribute("aria-valuetext", "100%");
  await button("ElevenLabs options").click();
  await page.getByRole("menuitem", { name: "Replace key" }).click();
  await expect(page.getByRole("dialog", { name: "Replace ElevenLabs API key" })).toBeVisible();
  await expect(key).toHaveValue("");
  await button("Cancel").click();
  await page.reload();
  const subscriptionCalls = elevenLabsActions.filter(action => action === "subscription").length;
  await button("Participants").click();
  await expect(button("Choose voice").first()).toBeVisible();
  await button("Choose voice").first().click();
  await page.getByRole("tab", { name: "Other", exact: true }).click();
  await expect(page.getByRole("tab", { name: "ElevenLabs" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Carly", exact: true })).toHaveCount(0);
  await button("Test voice").click();
  expect(elevenLabsActions.filter(action => action === "subscription")).toHaveLength(subscriptionCalls);
  await button("Voice settings").click();
  await page.getByRole("slider", { name: "Speaking speed" }).press("ArrowRight");
  await page.getByRole("switch", { name: "Speaker boost" }).click();
  await button("Audio").click();
  await expect(page.getByLabel("Speaking speed")).toHaveCount(0);
  await button("Conversation").click();
  await page.getByRole("button", { name: "Generate audio", exact: true }).first().click();
  await expect(button("Play audio")).toBeVisible();
  const photo = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.fillRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Message image").setInputFiles({ name: "photo.png", mimeType: "image/png",
    buffer: Buffer.from(photo, "base64") });
  await expect(button("Remove photo.png")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Message 1", exact: true })).toHaveCount(0);
  await expect(button("Play audio")).toHaveCount(0);
  await button("Vine Boom after message").click();
  await expect(button("Vine Boom after message")).toHaveAttribute("aria-pressed", "true");
  await button("Message 1 settings").click();
  await page.getByRole("slider", { name: "Voice end trim" }).press("End");
  await expect(page.getByRole("slider", { name: "Voice end trim" })).toHaveAttribute("aria-valuetext", "500 milliseconds");
  await button("Use project default").click();
  await expect(page.getByRole("slider", { name: "Voice end trim" })).toHaveAttribute("aria-valuetext", "350 milliseconds");
  await page.keyboard.press("Escape");
  await button("Add message").click();
  await expect(button("Sender for message 2: Participant 2")).toBeVisible();
  await button("Remove message 2").click();
  await button("Appearance").click();
  await page.getByLabel("Container border radius").press("Home");
  await page.getByLabel("Message text size").press("End");
  await page.reload();
  await expect(button("Remove photo.png")).toBeVisible();
  await expect(button("Vine Boom after message")).toHaveAttribute("aria-pressed", "true");
  await button("Generate Video").click();
  const dialog = page.getByRole("dialog", { name: "Your video is ready" });
  await expect(dialog).toBeVisible({ timeout: 45_000 });
  const download = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Download MP4" }).click();
  const file = await download;
  const path = await file.path();
  expect((await readFile(path!)).includes(Buffer.from("soun"))).toBeTruthy();
  await page.keyboard.press("Escape");
  await button("Audio").click();
  await button("ElevenLabs options").click();
  await page.getByRole("menuitem", { name: "Disconnect" }).click();
  await expect(button("Connect")).toBeVisible();
  await page.reload();
  await button("Audio").click();
  await expect(button("Connect")).toBeVisible();
});
