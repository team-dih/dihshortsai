import { expect, test } from "bun:test";
import { clearEdges, processMedia, replaceColor } from "./process";

test("removes similar edge pixels while preserving enclosed backdrop colors", () => {
  const data = new Uint8ClampedArray(5 * 5 * 4).fill(255);
  data[0] = 245;
  for (const index of [6, 7, 8, 11, 13, 16, 17, 18]) data[index * 4] = 0;
  clearEdges({ width: 5, height: 5, data } as ImageData, 0xffffff, 10);
  expect(data[3]).toBe(0);
  expect(data[24 * 4 + 3]).toBe(0);
  expect(data[12 * 4 + 3]).toBe(255);
  expect(data[11 * 4 + 3]).toBe(255);
});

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

