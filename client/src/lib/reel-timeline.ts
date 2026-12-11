import type { VideoProject } from "../types/fake_text";
import { effectSpeed, voiceClipId, type VoiceEffect } from "./voice-effects";

export const reelFps = 30;
export const defaultMessageTransitionMs = 200;
export const maxMessageTransitionMs = 1000;
export const maxMessageDelayMs = 5000;
export const maxVoiceEndTrimMs = 500;
export const defaultVoiceEndTrimMs = 350;
export const messageEasings = {
  linear: { label: "Linear", points: [0, 0, 1, 1] },
  "ease-in": { label: "Ease in", points: [1 / 3, 0, 2 / 3, 0] },
  "ease-out": { label: "Ease out", points: [1 / 3, 1, 2 / 3, 1] },
  "ease-in-out": { label: "Ease in-out", points: [0.42, 0, 0.58, 1] },
} as const;
export type MessageEasing = keyof typeof messageEasings;
export const defaultMessageEasing: MessageEasing = "ease-out";
export const defaultMessageFontWeight = 400;
export const defaultChatWidth = 90;
export const defaultChatBorderRadius = 14;
export const defaultMessageTextSize = 32;
export const messageFontFamily = '"Helvetica Neue", Arial, sans-serif';
export const messageFont = (size = defaultMessageTextSize, weight = defaultMessageFontWeight) => `${weight} ${size}px ${messageFontFamily}`;
export const lineHeight = 56;
export const bubblePaddingY = 15;
export const bubbleGap = 17;
export const chatPaddingX = 54;
// The bundled 0.862-second effect occupies 26 frames at 30 fps.
export const boomFrames = 26;
const maxPageHeight = 13 * lineHeight + 2 * bubblePaddingY;

type Bubble = { imageId?: string; height: number; lines: string[]; wrapped: boolean; from: number; page: number; outgoing: boolean };
type Narration = { from: number; frames: number; assetId: string; trimAfter?: number };

function wrapText(text: string, width: (value: string) => number, maxTextWidth: number) {
  const lines: string[] = [];
  let wrapped = false;
  for (const paragraph of text.split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const joined = line ? line + " " + word : word;
      if (width(joined) <= maxTextWidth) {
        line = joined;
        continue;
      }
      wrapped = true;
      if (line) lines.push(line);
      line = "";
      for (const { segment } of new Intl.Segmenter().segment(word)) {
        if (line && width(line + segment) > maxTextWidth) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    lines.push(line);
  }
  return { lines, wrapped };
}

export function buildReelTimeline(
  messages: VideoProject["messages"],
  width: (value: string) => number,
  chatWidth = defaultChatWidth,
  messageTransitionMs = defaultMessageTransitionMs,
  textSize = defaultMessageTextSize,
  imageRatios: Record<string, number> = {},
  messageDelayMs = 0,
  trimVoiceEndMs = defaultVoiceEndTrimMs,
  /** Speed and pitch effect of each sender's voice, by role. */
  voiceEffects: Partial<Record<string, VoiceEffect>> = {},
) {
  const delayFrames = Math.round(Math.max(0, Math.min(maxMessageDelayMs, messageDelayMs)) * reelFps / 1000);
  const revealFrames = Math.round(Math.max(0, Math.min(maxMessageTransitionMs, messageTransitionMs)) * reelFps / 1000);
  const widthPercent = Math.max(60, Math.min(100, chatWidth));
  const maxTextWidth = Math.floor(806 * widthPercent / 100) - 60;
  const imageWidth = Math.round((1080 * widthPercent / 100 - 2 * chatPaddingX) * 0.6);
  const bubbles: Bubble[] = [];
  const rowHeight = Math.round(lineHeight * textSize / 41);
  const booms: number[] = [];
  const narration: Narration[] = [];
  let page = 0;
  let usedHeight = 0;
  let cursor = revealFrames;
  for (const message of messages) {
    const text = message.image ? "" : message.text.trim();
    if (!text && !message.image) continue;
    if (bubbles.length) cursor += delayFrames;
    const imageHeight = message.image ? imageWidth * (imageRatios[message.image.id] ?? 0) : 0;
    const linesPerPage = Math.max(1, Math.floor((maxPageHeight - 2 * bubblePaddingY) / rowHeight));
    const { lines, wrapped } = wrapText(text, width, maxTextWidth);
    const audio = message.image ? undefined : message.audio;
    const effect = voiceEffects[message.senderId];
    const seconds = audio ? audio.durationSeconds / effectSpeed(effect) : Math.max(1.4, text.length / 15);
    const sourceFrames = Math.ceil(seconds * reelFps);
    const trimMs = Math.max(0, Math.min(maxVoiceEndTrimMs, message.trimVoiceEndMs ?? trimVoiceEndMs));
    const endTrim = audio ? Math.min(Math.round(trimMs * reelFps / 1000), Math.max(0, sourceFrames - 1)) : 0;
    const frames = Math.max(Math.ceil(lines.length / linesPerPage), sourceFrames - endTrim);
    if (audio) narration.push({ from: cursor, frames, assetId: voiceClipId(audio.assetId, effect), trimAfter: endTrim ? sourceFrames - endTrim : undefined });
    for (let i = 0; i < lines.length; i += linesPerPage) {
      const chunk = !text ? [] : lines.slice(i, i + linesPerPage);
      const imageId = i === 0 ? message.image?.id : undefined;
      const height = imageId ? imageHeight : chunk.length * rowHeight + 2 * bubblePaddingY;
      if (usedHeight && usedHeight + bubbleGap + height > maxPageHeight) {
        page++;
        usedHeight = 0;
      }
      bubbles.push({ imageId, height, lines: chunk, wrapped, page, outgoing: message.senderId === "outgoing", from: cursor + Math.floor(frames * i / lines.length) });
      usedHeight += (usedHeight ? bubbleGap : 0) + height;
    }
    cursor += frames;
    if (message.vineBoom) {
      booms.push(cursor);
      cursor += boomFrames;
    }
  }
  return { bubbles, narration, booms, rowHeight, textSize, maxTextWidth, imageWidth, widthPercent, revealFrames, durationInFrames: Math.max(reelFps, cursor) };
}

