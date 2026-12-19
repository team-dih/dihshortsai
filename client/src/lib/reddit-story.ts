import type { Caption } from "@remotion/captions";

import type { CaptionPresetId, CaptionStyle } from "./captions";
import { estimateSpeechMs, estimateWordTimings, type NarrationClip, type WordTiming } from "./narration";
import { defaultSpeechSettings, type SpeechSettings } from "./speech-config";
import { effectSpeed, voiceClipId, type VoiceEffect } from "./voice-effects";

/**
 * Reddit Story: a post card is read aloud over background gameplay, then the narrator tells the
 * story with captions. Everything here is plain data; the video is drawn in reddit-composition.tsx.
 */

export type RedditPost = {
  username: string;
  /** Square picture as a data URL; null shows the username's initial. */
  avatar: string | null;
  verified: boolean;
  /** Optional line under the name, e.g. "r/AskReddit" and "4h". */
  community: string;
  posted: string;
  /** Emoji shown as awards; empty hides the row. */
  awards: string;
  title: string;
  upvotes: string;
  comments: string;
};

export type PostAlignment = "top" | "center" | "bottom";

export const defaultCardStyle = {
  theme: "light" as "light" | "dark",
  alignment: "center" as PostAlignment,
  /** Card width, % of the frame. */
  width: 86,
  radius: 40,
  titleSize: 58,
  titleWeight: 700,
  showStats: true,
  animation: "pop" as "pop" | "fade" | "none",
  /** Keep the card up for the whole video instead of only while the title is read. */
  keepOnScreen: false,
  /** Seconds the card stays up when the title is not narrated. */
  silentSeconds: 3,
};

export type RedditCardStyle = typeof defaultCardStyle;

export const cardThemes = {
  light: { background: "#ffffff", text: "#0f1a1c", muted: "#576f76" },
  dark: { background: "#0e1113", text: "#f2f2f2", muted: "#8ba2ad" },
};

export type CaptionStart = "after-post" | "start";

export type RedditSettings = {
  /** False for the Story template: no post card, the narrator only tells the story. */
  postCard?: boolean;
  post: RedditPost;
  story: string;
  card?: Partial<RedditCardStyle>;
  captions: {
    enabled: boolean;
    start: CaptionStart;
    preset: CaptionPresetId;
    style?: Partial<CaptionStyle>;
  };
  narration: {
    voiceId: string;
    speech?: SpeechSettings;
    /** Speed and pitch applied to the saved clips, without regenerating them. */
    effects?: VoiceEffect;
    narrateTitle: boolean;
    /** Silence between the title and the story. */
    pauseMs: number;
    /** Generated clips by segment key; only the current segments are kept. */
    clips?: Record<string, NarrationClip>;
  };
  music: { track: "off" | "built-in" | "upload"; upload?: { id: string; name: string }; volume: number };
};

/** Captions sit in the middle of the frame in this template, whatever the preset. */
export const redditCaptionBase: Partial<CaptionStyle> = { position: 50 };

export function newRedditSettings(): RedditSettings {
  return {
    post: {
      username: "throwaway_4471", avatar: null, verified: false, community: "r/AmItheAsshole", posted: "4h",
      awards: "🏆🥇🔥💎❤️", title: "AITA for refusing to give my sister the money I saved for my own wedding?",
      upvotes: "24.8k", comments: "3.1k",
    },
    story: "",
    captions: { enabled: true, start: "after-post", preset: "bold-pop" },
    narration: { voiceId: "", narrateTitle: true, pauseMs: 500 },
    music: { track: "off", volume: 15 },
  };
}

/** Story template: the same video without the post card. */
export function newStorySettings(): RedditSettings {
  return { ...newRedditSettings(), postCard: false };
}

export const hasPostCard = (settings: RedditSettings) => settings.postCard !== false;

export const builtInMusic = "/wyr/bgm.mp3";

/** Longest piece of story sent to the voice in one request (the API allows 2,000 characters). */
const maxSegmentCharacters = 1800;

/** Breaks an over-long paragraph at sentence ends, and an over-long sentence at spaces. */
function splitParagraph(paragraph: string): string[] {
  if (paragraph.length <= maxSegmentCharacters) return [paragraph];
  const pieces: string[] = [];
  for (const sentence of paragraph.match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) ?? [paragraph]) {
    let rest = sentence.trim();
    while (rest.length > maxSegmentCharacters) {
      const space = rest.lastIndexOf(" ", maxSegmentCharacters);
      const cut = space > 0 ? space : maxSegmentCharacters;
      pieces.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) pieces.push(rest);
  }
  return pieces;
}

/** Splits the story into as few pieces as the voice can read in one go, breaking between paragraphs. */
export function storySegments(story: string): string[] {
  const pieces = story.split(/\n\s*\n/).map(paragraph => paragraph.replace(/\s+/g, " ").trim()).filter(Boolean).flatMap(splitParagraph);
  const segments: string[] = [];
  for (const piece of pieces) {
    const last = segments.at(-1);
    if (last !== undefined && last.length + piece.length + 2 <= maxSegmentCharacters) segments[segments.length - 1] = `${last}\n\n${piece}`;
    else segments.push(piece);
  }
  return segments;
}

/** A short, stable id for one narrated piece: text, voice and voice settings. */
export function segmentKey(script: string, voiceId: string, speech: SpeechSettings) {
  const value = JSON.stringify([script, voiceId, speech]);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export type NarrationSegment = { key: string; script: string; part: "title" | "story" };

/** What the narrator reads, in order. */
export function narrationSegments(settings: RedditSettings): NarrationSegment[] {
  const { voiceId, speech = defaultSpeechSettings, narrateTitle } = settings.narration;
  const title = settings.post.title.trim();
  return [
    ...(hasPostCard(settings) && narrateTitle && title ? [{ script: title, part: "title" as const }] : []),
    ...storySegments(settings.story).map(script => ({ script, part: "story" as const })),
  ].map(segment => ({ ...segment, key: segmentKey(segment.script, voiceId, speech) }));
}

export type RedditTimeline = ReturnType<typeof buildRedditTimeline>;

const tailMs = 800;

/**
 * Places the narration on the video's clock. Pieces without generated audio get an estimated
 * length, so the preview and captions work before any voice is generated.
 */
export function buildRedditTimeline(settings: RedditSettings, fps: number) {
  const card = { ...defaultCardStyle, ...settings.card };
  const clips: { from: number; frames: number; assetId: string }[] = [];
  const titleWords: WordTiming[] = [];
  const storyWords: WordTiming[] = [];
  const segments = narrationSegments(settings);
  const narratedTitle = segments[0]?.part === "title";
  // A silent card stays up for a set time; a narrated one until the title has been read.
  let cursorMs = narratedTitle || !hasPostCard(settings) ? 0 : card.silentSeconds * 1000;
  let postEndMs = cursorMs;
  let missing = 0;

  const effect = settings.narration.effects;
  const speed = effectSpeed(effect);
  for (const segment of segments) {
    const clip = settings.narration.clips?.[segment.key];
    // The effect speeds the whole clip up evenly, so word timings scale with it.
    const durationMs = (clip ? clip.durationSeconds * 1000 : estimateSpeechMs(segment.script)) / speed;
    const words = clip?.words?.map(word => ({ ...word, startMs: word.startMs / speed, endMs: word.endMs / speed }))
      ?? estimateWordTimings(segment.script, durationMs);
    if (clip) clips.push({ from: Math.round((cursorMs / 1000) * fps), frames: Math.ceil((durationMs / 1000) * fps), assetId: voiceClipId(clip.assetId, effect) });
    else missing++;
    (segment.part === "title" ? titleWords : storyWords).push(...words.map(word => ({ ...word, startMs: word.startMs + cursorMs, endMs: word.endMs + cursorMs })));
    cursorMs += durationMs;
    if (segment.part === "title") postEndMs = cursorMs += settings.narration.pauseMs;
  }

  const endMs = cursorMs + tailMs;
  return {
    postEndFrame: Math.round((postEndMs / 1000) * fps),
    durationInFrames: Math.max(1, Math.round((endMs / 1000) * fps)),
    clips,
    titleWords,
    storyWords,
    segments: segments.length,
    missing,
  };
}

/** Word timings as @remotion/captions tokens: every word but the first starts with a space. */
export function toCaptions(words: WordTiming[]): Caption[] {
  return words.map((word, index) => ({
    text: (index ? " " : "") + word.text, startMs: word.startMs, endMs: Math.max(word.endMs, word.startMs + 60),
    timestampMs: null, confidence: null,
  }));
}

/** Initial for a missing profile picture. */
export function usernameInitial(username: string) {
  return Array.from(username.replace(/^u\//i, "").trim())[0]?.toLocaleUpperCase() ?? "R";
}

/** Splits emoji text into single symbols (keeps multi-part emoji together). */
export function awardSymbols(awards: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(segmenter.segment(awards), part => part.segment).filter(part => part.trim());
}
