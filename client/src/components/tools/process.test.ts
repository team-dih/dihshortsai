import { expect, test } from "bun:test";
import { processMedia, replaceColor } from "./process";

test("green screen uses the corresponding backdrop pixel and respects tolerance", () => {
  const pixels = new Uint8ClampedArray([255, 0, 0, 255, 3, 251, 0, 255]);
  replaceColor(pixels, new Uint8ClampedArray([0, 0, 0, 255, 20, 40, 60, 255]), 0x00ff00, 5);
  expect([...pixels]).toEqual([255, 0, 0, 255, 20, 40, 60, 255]);
});

test("rejects inverted trim ranges before starting an export", async () => {
  const form = new FormData();
  form.set("start", "2");
  form.set("end", "1");
  await expect(processMedia("video-trimmer", new File([], "video.mp4"), form,
    new AbortController().signal, () => {})).rejects.toThrow("End time");
});

