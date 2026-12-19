/**
 * Split Screen: the user's own clip (a podcast, a movie scene, a stream) in one half of the frame
 * and gameplay in the other, with word-by-word captions sitting on the seam. The clip keeps its
 * sound; the gameplay is there to hold attention and stays muted unless turned up.
 *
 * The clip, its transcript and caption style live in the project's `captions` settings (shared with
 * Auto Captions); the gameplay is the project's `background`. This file holds the layout only.
 */

export type SplitSettings = {
  /** Share of the frame the clip takes, in %. */
  clipShare: number;
  /** Clip in the top half (the usual layout) or the bottom half. */
  clipOnTop: boolean;
  /** Framing of the clip inside its half when it fills it: zoom and focus point in %. */
  focus: { zoom: number; x: number; y: number };
  /** A line between the halves; width 0 hides it. */
  divider: { width: number; color: string };
  /** Gameplay sound, 0–100. Muted by default so it doesn't fight the clip. */
  gameplayVolume: number;
};

export const splitPresets: { label: string; clipShare: number }[] = [
  { label: "50 / 50", clipShare: 50 },
  { label: "60 / 40", clipShare: 60 },
  { label: "40 / 60", clipShare: 40 },
];

export function newSplitSettings(): SplitSettings {
  return { clipShare: 50, clipOnTop: true, focus: { zoom: 1, x: 50, y: 50 }, divider: { width: 0, color: "#000000" }, gameplayVolume: 0 };
}

/** The two halves of the 1080 × 1920 frame, in px. */
export function splitBoxes({ clipShare, clipOnTop }: Pick<SplitSettings, "clipShare" | "clipOnTop">) {
  const clipHeight = Math.round((1920 * clipShare) / 100);
  const clip = { left: 0, top: clipOnTop ? 0 : 1920 - clipHeight, width: 1080, height: clipHeight };
  const gameplay = { left: 0, top: clipOnTop ? clipHeight : 0, width: 1080, height: 1920 - clipHeight };
  return { clip, gameplay, seam: clipOnTop ? clipHeight : 1920 - clipHeight };
}

/** Where `media` sits inside `box`: filling it (zoomed, panned to the focus point) or shown whole. */
export function placeInBox(
  media: { width: number; height: number },
  box: { width: number; height: number },
  fit: "cover" | "contain",
  focus = { zoom: 1, x: 50, y: 50 },
) {
  const scale = fit === "cover"
    ? Math.max(box.width / media.width, box.height / media.height) * focus.zoom
    : Math.min(box.width / media.width, box.height / media.height);
  const width = media.width * scale;
  const height = media.height * scale;
  const x = fit === "cover" ? focus.x / 100 : 0.5;
  const y = fit === "cover" ? focus.y / 100 : 0.5;
  return { width, height, left: (box.width - width) * x, top: (box.height - height) * y };
}
