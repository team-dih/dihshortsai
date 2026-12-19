import type { NarrationClip } from "./narration";
import { segmentKey, type RedditSettings } from "./reddit-story";
import { defaultSpeechSettings, type SpeechSettings } from "./speech-config";
import { effectSpeed, voiceClipId, type VoiceEffect } from "./voice-effects";

/**
 * Top 5 (or Top 3–9): the user's clips play one after another, counting down to #1. The title
 * stays at the top and the ranked list under it fills in as each clip starts. Between clips a
 * "bass boost" transition cuts to black with a bass drop and the next number punched in.
 * Everything here is plain data; the video is drawn in top-list-composition.tsx.
 */

export const rankCounts = [3, 4, 5, 6, 7, 8, 9] as const;

export const topListFonts = ["Anton", "Bangers", "Bebas Neue", "Luckiest Guy", "Archivo Black", "Montserrat", "Impact", "Arial Black"] as const;
export type TopListFont = (typeof topListFonts)[number];

export type TopListLayout = "full" | "blur" | "split";

export const layoutOptions: { value: TopListLayout; label: string; description: string }[] = [
  { value: "blur", label: "Window on blur", description: "The clip in a rounded window over a blurred copy of itself." },
  { value: "full", label: "Full screen", description: "The clip fills the frame, the list sits over it." },
  { value: "split", label: "Split screen", description: "The clip on top, gameplay underneath." },
];

export type TopListVideo = { id: string; name: string; durationSeconds: number; width: number; height: number };

export type TopListItem = {
  id: string;
  label: string;
  video?: TopListVideo;
  /** Part of the clip that plays, in seconds. */
  trimStart: number;
  trimEnd: number;
  muted: boolean;
  /** What the narrator says when this entry starts; empty reads "Number 5. <label>". */
  voiceover: string;
};

export type TopListStyle = {
  font: TopListFont;
  uppercase: boolean;
  titleSize: number;
  titleColor: string;
  /** A rounded box behind each line of the title, TikTok style. */
  titleBox: boolean;
  titleBoxColor: string;
  titleBoxTextColor: string;
  labelSize: number;
  labelColor: string;
  numberColor: string;
  /** Gold, silver and bronze numbers for the top three. */
  podiumColors: boolean;
  /** "medals" shows 🥇🥈🥉 for the top three. */
  numbers: "plain" | "medals";
  /** 👑 after the #1 entry once it is revealed. */
  crown: boolean;
  outlineColor: string;
  /** Visible outline thickness in px; 0 turns it off. */
  outlineWidth: number;
  /** Numbers of entries still to come are shown, so viewers see how many are left. */
  showUpcoming: boolean;
};

export const defaultTopListStyle: TopListStyle = {
  font: "Anton", uppercase: true,
  titleSize: 84, titleColor: "#ffffff", titleBox: true, titleBoxColor: "#ffffff", titleBoxTextColor: "#000000",
  labelSize: 64, labelColor: "#ffffff", numberColor: "#ffffff", podiumColors: true,
  numbers: "plain", crown: true, outlineColor: "#000000", outlineWidth: 6, showUpcoming: true,
};

export type MusicSettings = RedditSettings["music"];

export type TopListSettings = {
  count: number;
  title: string;
  /** Index 0 is #1. Entries past `count` are kept so lowering the count loses nothing. */
  items: TopListItem[];
  /** countdown plays the last rank first and ends on #1. */
  order: "countdown" | "countup";
  style?: Partial<TopListStyle>;
  layout: TopListLayout;
  /** Blur of the background copy in the "blur" layout, px. */
  blur: number;
  transition: { bassBoost: boolean; seconds: number; volume: number };
  narration: {
    voiceId: string;
    speech?: SpeechSettings;
    effects?: VoiceEffect;
    readTitle: boolean;
    readRanks: boolean;
    clips?: Record<string, NarrationClip>;
  };
  /** Volume of the clips' own sound, 0–100. */
  clipVolume: number;
  music: MusicSettings;
};

export function newTopListItem(): TopListItem {
  return { id: crypto.randomUUID(), label: "", trimStart: 0, trimEnd: 0, muted: false, voiceover: "" };
}

export function newTopListSettings(): TopListSettings {
  return {
    count: 5,
    title: "Top 5 most insane moments ever caught on camera",
    items: Array.from({ length: 5 }, newTopListItem),
    order: "countdown",
    layout: "blur",
    blur: 40,
    transition: { bassBoost: true, seconds: 0.7, volume: 80 },
    narration: { voiceId: "", readTitle: true, readRanks: true },
    clipVolume: 100,
    music: { track: "off", volume: 15 },
  };
}

export const resolveTopListStyle = (settings: Pick<TopListSettings, "style">): TopListStyle => ({ ...defaultTopListStyle, ...settings.style });

/** The entries in the video, each with its rank, in the order they play. */
export function playOrder(settings: TopListSettings) {
  const ranked = Array.from({ length: settings.count }, (_, index) => ({ rank: index + 1, item: settings.items[index] ?? newTopListItem() }));
  return settings.order === "countdown" ? ranked.reverse() : ranked;
}

/** Seconds of a clip that play. */
export function clipSeconds(item: TopListItem) {
  if (!item.video) return 0;
  const end = item.trimEnd > item.trimStart ? Math.min(item.trimEnd, item.video.durationSeconds) : item.video.durationSeconds;
  return Math.max(0.5, end - item.trimStart);
}

export function rankScript(rank: number, item: TopListItem) {
  const custom = item.voiceover.trim();
  if (custom) return custom;
  const label = item.label.trim();
  return label ? `Number ${rank}. ${label}.` : `Number ${rank}.`;
}

export type TopListSegment = { key: string; script: string; part: "title" | number };

/** What the narrator reads, in order: the title, then each rank as it comes up. */
export function topListSegments(settings: TopListSettings): TopListSegment[] {
  const { voiceId, speech = defaultSpeechSettings, readTitle, readRanks } = settings.narration;
  const title = settings.title.replace(/\s+/g, " ").trim();
  return [
    ...(readTitle && title ? [{ script: title, part: "title" as const }] : []),
    ...(readRanks ? playOrder(settings).map(({ rank, item }) => ({ script: rankScript(rank, item), part: rank })) : []),
  ].map(segment => ({ ...segment, key: segmentKey(segment.script, voiceId, speech) }));
}

/** Length of an entry with no clip yet, so the preview still shows it. */
const placeholderMs = 3000;
/** Gap after the narrator stops before the next part can start. */
const voiceGapMs = 250;

export type TopListEntry = {
  rank: number; label: string; from: number; frames: number;
  item: TopListItem;
};

/**
 * Places every entry, transition and voice clip on the video's clock. Narration that hasn't been
 * generated takes no time, so the preview works before any voice exists.
 */
export function buildTopListTimeline(settings: TopListSettings, fps: number) {
  const toFrames = (ms: number) => Math.round((ms / 1000) * fps);
  const segments = topListSegments(settings);
  const speed = effectSpeed(settings.narration.effects);
  const voice = (part: TopListSegment["part"]) => {
    const segment = segments.find(item => item.part === part);
    const clip = segment && settings.narration.clips?.[segment.key];
    return clip ? { ms: (clip.durationSeconds * 1000) / speed, assetId: voiceClipId(clip.assetId, settings.narration.effects) } : null;
  };
  const voices: { from: number; frames: number; assetId: string }[] = [];
  const entries: TopListEntry[] = [];
  const transitions: { from: number; frames: number; rank: number }[] = [];
  const transitionMs = settings.transition.bassBoost ? settings.transition.seconds * 1000 : 0;
  let cursor = 0;

  playOrder(settings).forEach(({ rank, item }, index) => {
    if (index > 0 && transitionMs) {
      transitions.push({ from: toFrames(cursor), frames: toFrames(transitionMs), rank });
      cursor += transitionMs;
    }
    const start = cursor;
    let voiceAt = start;
    // The title is read over the first clip's opening frames, before its number is called.
    const title = index === 0 ? voice("title") : null;
    if (title) {
      voices.push({ from: toFrames(voiceAt), frames: Math.ceil((title.ms / 1000) * fps), assetId: title.assetId });
      voiceAt += title.ms + voiceGapMs;
    }
    const call = voice(rank);
    if (call) {
      voices.push({ from: toFrames(voiceAt), frames: Math.ceil((call.ms / 1000) * fps), assetId: call.assetId });
      voiceAt += call.ms + voiceGapMs;
    }
    const clipMs = item.video ? clipSeconds(item) * 1000 : placeholderMs;
    const length = Math.max(clipMs, voiceAt - start);
    entries.push({ rank, label: item.label, from: toFrames(start), frames: toFrames(start + length) - toFrames(start), item });
    cursor += length;
  });

  const durationInFrames = Math.max(1, toFrames(cursor));
  return {
    entries, transitions, voices, durationInFrames,
    missing: segments.filter(segment => !settings.narration.clips?.[segment.key]).length,
    segments: segments.length,
  };
}

export type TopListTimeline = ReturnType<typeof buildTopListTimeline>;

export const podium = ["#ffd23f", "#d9dde3", "#e0904a"];
export const medals = ["🥇", "🥈", "🥉"];
