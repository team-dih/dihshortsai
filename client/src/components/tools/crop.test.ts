import { expect, test } from "bun:test";
import { editCrop, fullFrame, guides, moveCrop, resizeCrop, shapeCrop, type Handle } from "./crop";

const frame = { width: 1080, height: 1920 };
const box = { x: 200, y: 400, w: 400, h: 600 };

test("moves inside the frame and snaps to center", () => {
  expect(moveCrop(box, -999, 9999, frame)).toEqual({ ...box, x: 0, y: 1320 });
  expect(moveCrop(box, 135, 0, frame, 10).x).toBe(340);
  expect(guides({ ...box, x: 340 }, frame).x).toEqual([1 / 2]);
});

test("free resize keeps the opposite corner and a usable minimum", () => {
  expect(resizeCrop(box, "se", 100, 50, frame, null)).toEqual({ x: 200, y: 400, w: 500, h: 650 });
  expect(resizeCrop(box, "nw", 100, 50, frame, null)).toEqual({ x: 300, y: 450, w: 300, h: 550 });
  expect(resizeCrop(box, "e", -9999, 0, frame, null).w).toBe(32);
});

test("locked shapes keep their ratio, stay in frame and stay even from every handle", () => {
  for (const ratio of [16 / 9, 9 / 16, 1, 4 / 3, 4 / 5, 21 / 9]) {
    const start = shapeCrop({ x: 100, y: 1500, w: 100, h: 100 }, ratio, frame);
    for (const handle of ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as Handle[]) for (const d of [-5000, -333, 77, 5000]) {
      const crop = resizeCrop(start, handle, d, d, frame, ratio, 8);
      expect(Math.abs(crop.w - crop.h * ratio)).toBeLessThanOrEqual(1 + ratio);
      expect(crop.w % 2 + crop.h % 2).toBe(0);
      expect(crop.x >= 0 && crop.y >= 0 && crop.x + crop.w <= 1080 && crop.y + crop.h <= 1920).toBe(true);
    }
  }
});

test("typed values are clamped and odd frames give even crops", () => {
  expect(editCrop(box, "w", 9999, frame, null)).toEqual({ ...box, w: 880 });
  expect(editCrop(box, "h", 300, frame, 1)).toMatchObject({ w: 300, h: 300 });
  expect(fullFrame({ width: 855, height: 481 })).toEqual({ x: 0, y: 0, w: 854, h: 480 });
});
