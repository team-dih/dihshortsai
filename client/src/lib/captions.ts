import { createTikTokStyleCaptions, parseSrt, serializeSrt, type Caption } from "@remotion/captions";

/**
 * Auto Captions: word-level captions over the user's own video.
 *
 * Words are stored as @remotion/captions `Caption`s, one per whole word. Every word but the
 * first starts with a space, which is what `createTikTokStyleCaptions` uses to find word
 * boundaries when it groups words into on-screen pages.
 */

export type CaptionsVideo = { id: string; name: string; durationSeconds: number; width: number; height: number };

export const captionFonts = {
  "Arial Black": '"Arial Black", "Arial Bold", Arial, sans-serif',
  Impact: 'Impact, "Arial Black", sans-serif',
  Arial: "Arial, Helvetica, sans-serif",
  Verdana: "Verdana, sans-serif",
  "Trebuchet MS": '"Trebuchet MS", sans-serif',
  Georgia: "Georgia, serif",
};

/**
 * How a page of words is drawn:
 * - highlight: whole page visible, the spoken word switches to the accent color.
 * - karaoke: words light up in the accent color as they are spoken and stay lit.
 * - box: plain words on a rounded backdrop, the spoken word gets an accent pill.
 * - word: one big word at a time.
 */
export type CaptionMode = "highlight" | "karaoke" | "box" | "word";

export type CaptionAnimation = "pop" | "bounce" | "fade" | "slide" | "none";

export const captionAnimations: { value: CaptionAnimation; label: string }[] = [
  { value: "pop", label: "Pop" }, { value: "bounce", label: "Bounce" }, { value: "fade", label: "Fade" },
  { value: "slide", label: "Slide up" }, { value: "none", label: "None" },
];

export type CaptionStyle = {
  mode: CaptionMode;
  font: keyof typeof captionFonts;
  weight: number;
  /** Font size in px on the 1080 × 1920 canvas. */
  size: number;
  uppercase: boolean;
  textColor: string;
  accentColor: string;
  outlineColor: string;
  /** Visible outline thickness in px; 0 turns it off. */
  outlineWidth: number;
  /** Backdrop behind the text in "box" mode. */
  boxColor: string;
  /** Soft glow in the accent color around the spoken word. */
  glow: boolean;
  /** Vertical centre of the captions, in % from the top. */
  position: number;
  /** How long one on-screen page may run before the next word starts a new page. */
  pageMs: number;
  /** How each page (or word, in "word" mode) comes in. */
  animation: CaptionAnimation;
  /** Words appear one by one as they are spoken instead of the whole page at once. */
  reveal: boolean;
};

export type CaptionPresetId = "bold-pop" | "karaoke" | "boxed" | "one-word" | "neon";

export const captionPresets: Record<CaptionPresetId, { name: string; description: string; style: CaptionStyle }> = {
  "bold-pop": {
    name: "Bold Pop",
    description: "Chunky white words, the spoken one pops in yellow.",
    style: {
      mode: "highlight", font: "Arial Black", weight: 900, size: 86, uppercase: true,
      textColor: "#ffffff", accentColor: "#ffd60a", outlineColor: "#000000", outlineWidth: 6,
      boxColor: "#000000b3", glow: false, position: 70, pageMs: 1200, animation: "pop", reveal: false,
    },
  },
  karaoke: {
    name: "Karaoke",
    description: "Words fill in as they are spoken.",
    style: {
      mode: "karaoke", font: "Arial Black", weight: 900, size: 78, uppercase: true,
      textColor: "#ffffffb3", accentColor: "#22d3ee", outlineColor: "#000000", outlineWidth: 5,
      boxColor: "#000000b3", glow: false, position: 72, pageMs: 1600, animation: "none", reveal: false,
    },
  },
  boxed: {
    name: "Boxed",
    description: "Clean sentence-case text on a dark rounded box.",
    style: {
      mode: "box", font: "Arial", weight: 700, size: 64, uppercase: false,
      textColor: "#ffffff", accentColor: "#8b5cf6", outlineColor: "#000000", outlineWidth: 0,
      boxColor: "#000000b3", glow: false, position: 78, pageMs: 1800, animation: "none", reveal: false,
    },
  },
  "one-word": {
    name: "One Word",
    description: "One huge word at a time, punched in.",
    style: {
      mode: "word", font: "Impact", weight: 900, size: 150, uppercase: true,
      textColor: "#ffffff", accentColor: "#ffffff", outlineColor: "#000000", outlineWidth: 9,
      boxColor: "#000000b3", glow: false, position: 50, pageMs: 0, animation: "pop", reveal: false,
    },
  },
  neon: {
    name: "Neon",
    description: "Glowing words with a bright accent.",
    style: {
      mode: "highlight", font: "Trebuchet MS", weight: 700, size: 80, uppercase: true,
      textColor: "#ffffff", accentColor: "#ff2bd6", outlineColor: "#000000", outlineWidth: 0,
      boxColor: "#000000b3", glow: true, position: 68, pageMs: 1200, animation: "pop", reveal: false,
    },
  },
};

export type CaptionsSettings = {
  video?: CaptionsVideo;
  words: Caption[];
  preset: CaptionPresetId;
  /** Tweaks on top of the preset; picking another preset clears them. */
  style?: Partial<CaptionStyle>;
  /** How a video that is not 9:16 fills the frame. */
  fit: "cover" | "contain";
};

export function newCaptionsSettings(): CaptionsSettings {
  return { words: [], preset: "bold-pop", fit: "cover" };
}

/** `base` is a template's own default on top of every preset, e.g. a different position. */
export function resolveCaptionStyle({ preset, style }: Pick<CaptionsSettings, "preset" | "style">, base?: Partial<CaptionStyle>): CaptionStyle {
  const resolved = { ...captionPresets[preset].style, ...base, ...style };
  // Projects saved before animations could be chosen store a pop on/off flag instead.
  const legacy = (style as { animate?: boolean } | undefined)?.animate;
  if (legacy !== undefined && !style?.animation) resolved.animation = legacy ? "pop" : "none";
  return resolved;
}

export function captionPages(words: Caption[], style: CaptionStyle) {
  return createTikTokStyleCaptions({
    captions: words,
    combineTokensWithinMilliseconds: style.mode === "word" ? 0 : style.pageMs,
    breakOnSilenceAfterMilliseconds: 800,
  }).pages;
}

const specialToken = /^\s*(\[_[^\]]*\]|<\|[^|]*\|>)\s*$/;

/**
 * Normalizes captions into whole words: drops Whisper's special tokens, joins sub-word
 * tokens (no leading space) onto the word before them, and fixes spacing.
 */
export function toWords(captions: Caption[]): Caption[] {
  const words: Caption[] = [];
  for (const caption of captions) {
    if (!caption.text.trim() || specialToken.test(caption.text)) continue;
    const previous = words.at(-1);
    if (previous && !/^\s/.test(caption.text)) {
      previous.text += caption.text;
      previous.endMs = Math.max(previous.endMs, caption.endMs);
      continue;
    }
    words.push({ ...caption, text: caption.text.trim() });
  }
  // Whisper often squeezes the last word of a segment into ~0 ms at the segment's end. Give
  // such words a length that fits their letters, taken from the silence before them.
  words.forEach((word, index) => {
    if (word.endMs - word.startMs >= 80) return;
    const spoken = Math.min(600, 60 * word.text.replace(/\W/g, "").length + 80);
    word.startMs = Math.max(words[index - 1]?.endMs ?? 0, word.startMs - spoken);
    word.endMs = Math.max(word.endMs, word.startMs + 80);
  });
  return spaced(words);
}

function spaced(words: Caption[]): Caption[] {
  return words.map((word, index) => ({ ...word, text: (index ? " " : "") + word.text.trim() }));
}

export type CaptionLine = { start: number; end: number; startMs: number; endMs: number; text: string };

/** Groups words into editable transcript lines: break on pauses, sentence ends and length. */
export function captionLines(words: Caption[]): CaptionLine[] {
  const lines: CaptionLine[] = [];
  let start = 0;
  words.forEach((word, index) => {
    const next = words[index + 1];
    const sentenceEnd = /[.?!…]["')\]]?$/.test(word.text.trim());
    const pause = next ? next.startMs - word.endMs > 700 : true;
    if (!next || sentenceEnd || pause || index - start + 1 >= 8) {
      const slice = words.slice(start, index + 1);
      lines.push({
        start, end: index + 1, startMs: slice[0].startMs, endMs: word.endMs,
        text: slice.map(item => item.text.trim()).join(" "),
      });
      start = index + 1;
    }
  });
  return lines;
}

/** Spreads `text` over [startMs, endMs], each word getting time in proportion to its length. */
function timedWords(text: string, startMs: number, endMs: number): Caption[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const weights = tokens.map(token => token.length + 1);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = startMs;
  return tokens.map((token, index) => {
    const from = cursor;
    cursor = index === tokens.length - 1 ? endMs : cursor + ((endMs - startMs) * weights[index]) / total;
    return { text: token, startMs: Math.round(from), endMs: Math.round(cursor), timestampMs: null, confidence: null };
  });
}

/** Replaces one transcript line. Same word count keeps every word's timing. */
export function editLine(words: Caption[], line: CaptionLine, text: string): Caption[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const old = words.slice(line.start, line.end);
  const replacement = tokens.length === old.length
    ? old.map((word, index) => ({ ...word, text: tokens[index] }))
    : timedWords(text, line.startMs, line.endMs);
  return spaced([...words.slice(0, line.start), ...replacement, ...words.slice(line.end)]);
}

export function removeLine(words: Caption[], line: CaptionLine): Caption[] {
  return spaced([...words.slice(0, line.start), ...words.slice(line.end)]);
}

/** Adds a line right after `after` (or at the start), in the gap before the next word. */
export function insertLine(words: Caption[], after: CaptionLine | null, durationMs: number, text = "New caption"): Caption[] {
  const index = after?.end ?? 0;
  const from = after ? after.endMs + 100 : 0;
  const nextStart = words[index]?.startMs ?? durationMs;
  const to = Math.max(from + 300, Math.min(from + 1500, nextStart - 50, durationMs));
  return spaced([...words.slice(0, index), ...timedWords(text, from, to), ...words.slice(index)]);
}

export function wordsFromSrt(input: string): Caption[] {
  const { captions } = parseSrt({ input });
  return spaced(captions.flatMap(caption => timedWords(caption.text.replace(/\s+/g, " "), caption.startMs, caption.endMs)));
}

export function wordsToSrt(words: Caption[]): string {
  return serializeSrt({ lines: captionLines(words).map(line => spaced(words.slice(line.start, line.end))) });
}

export function formatTimestamp(ms: number) {
  const seconds = Math.max(0, ms) / 1000;
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
}
