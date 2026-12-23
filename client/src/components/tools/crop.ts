/** Crop geometry in video pixels. Width and height stay even because H.264 requires it. */
export type Crop = { x: number; y: number; w: number; h: number };
export type Frame = { width: number; height: number };
/** Compass corners and edges, e.g. "nw" or "e". */
export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

const smallest = 32;
export const snapLines = [1 / 3, 1 / 2, 2 / 3];

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const fullFrame = ({ width, height }: Frame): Crop => ({ x: 0, y: 0, w: width & ~1, h: height & ~1 });

function tidy({ x, y, w, h }: Crop, frame: Frame): Crop {
  const width = clamp(Math.round(w / 2) * 2, Math.min(smallest, frame.width & ~1), frame.width & ~1);
  const height = clamp(Math.round(h / 2) * 2, Math.min(smallest, frame.height & ~1), frame.height & ~1);
  return {
    x: clamp(Math.round(x), 0, frame.width - width), y: clamp(Math.round(y), 0, frame.height - height),
    w: width, h: height,
  };
}

/** Distance to the nearest center or thirds line, or 0 when none is within reach. */
function pull(points: number[], length: number, reach: number) {
  const offsets = points.flatMap(point => snapLines.map(line => line * length - point));
  const nearest = offsets.reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a);
  return Math.abs(nearest) <= reach ? nearest : 0;
}

export function moveCrop(crop: Crop, dx: number, dy: number, frame: Frame, reach = 0): Crop {
  const x = crop.x + dx, y = crop.y + dy;
  return tidy({
    ...crop,
    x: x + pull([x, x + crop.w / 2, x + crop.w], frame.width, reach),
    y: y + pull([y, y + crop.h / 2, y + crop.h], frame.height, reach),
  }, frame);
}

export function resizeCrop(crop: Crop, handle: Handle, dx: number, dy: number, frame: Frame, ratio: number | null, reach = 0): Crop {
  const west = handle.includes("w"), east = handle.includes("e"), north = handle.includes("n"), south = handle.includes("s");
  let left = crop.x, right = crop.x + crop.w, top = crop.y, bottom = crop.y + crop.h;
  const edge = (value: number, length: number, min: number, max: number) => clamp(value + pull([value], length, reach), min, max);
  if (west) left = edge(left + dx, frame.width, 0, right - smallest);
  if (east) right = edge(right + dx, frame.width, left + smallest, frame.width);
  if (north) top = edge(top + dy, frame.height, 0, bottom - smallest);
  if (south) bottom = edge(bottom + dy, frame.height, top + smallest, frame.height);
  if (!ratio) return tidy({ x: left, y: top, w: right - left, h: bottom - top }, frame);

  // Locked: the opposite side stays put, and an edge handle grows the other axis around its center.
  const centerX = crop.x + crop.w / 2, centerY = crop.y + crop.h / 2;
  const roomX = west ? crop.x + crop.w : east ? frame.width - crop.x : 2 * Math.min(centerX, frame.width - centerX);
  const roomY = north ? crop.y + crop.h : south ? frame.height - crop.y : 2 * Math.min(centerY, frame.height - centerY);
  const byWidth = right - left, byHeight = (bottom - top) * ratio;
  const wanted = !(north || south) ? byWidth : !(west || east) ? byHeight : Math.max(byWidth, byHeight);
  const w = Math.min(Math.max(wanted, smallest, smallest * ratio), roomX, roomY * ratio);
  const h = w / ratio;
  return tidy({
    x: west ? crop.x + crop.w - w : east ? crop.x : centerX - w / 2,
    y: north ? crop.y + crop.h - h : south ? crop.y : centerY - h / 2, w, h,
  }, frame);
}

/** Largest crop of this shape, kept as close to the current center as the frame allows. */
export function shapeCrop(crop: Crop, ratio: number, frame: Frame): Crop {
  const w = Math.min(frame.width, frame.height * ratio), h = w / ratio;
  return tidy({ x: crop.x + (crop.w - w) / 2, y: crop.y + (crop.h - h) / 2, w, h }, frame);
}

/** One typed field. Size fields keep the top-left corner in place. */
export function editCrop(crop: Crop, field: keyof Crop, value: number, frame: Frame, ratio: number | null): Crop {
  if (field === "x" || field === "y") return tidy({ ...crop, [field]: value }, frame);
  const change = value - crop[field];
  return resizeCrop(crop, field === "w" ? "e" : "s", change, change, frame, ratio);
}

/** Center and thirds lines the crop currently lines up with, as shares of the frame. */
export function guides(crop: Crop, frame: Frame) {
  const on = (points: number[], length: number) => snapLines.filter(line => points.some(p => Math.abs(p - line * length) <= 1.5));
  return {
    x: on([crop.x, crop.x + crop.w / 2, crop.x + crop.w], frame.width),
    y: on([crop.y, crop.y + crop.h / 2, crop.y + crop.h], frame.height),
  };
}
