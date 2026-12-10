import { isElevenVoice, synthesizeElevenVoice } from "./elevenlabs";
import { readCachedMedia, runMediaTransaction } from "./media-store";
import { generateMessageAudio } from "./message-audio";
import { defaultSpeechSettings, type SpeechSettings } from "./speech-config";

/**
 * Narration with word timings, for templates that caption what the narrator says.
 *
 * ElevenLabs voices return when each character is spoken, so captions follow the voice exactly.
 * Speechify returns audio only: its words are spread over the clip by length and punctuation.
 */

export type WordTiming = { text: string; startMs: number; endMs: number };

export type NarrationClip = {
  assetId: string;
  durationSeconds: number;
  words: WordTiming[];
  /** False when the word timings are estimated rather than reported by the voice. */
  timed: boolean;
};

type StoredClip = NarrationClip & { blob: Blob };

/** Average narration pace, used before any audio exists. */
const wordsPerSecond = 2.7;

function wordWeight(word: string) {
  const letters = word.replace(/[^\p{L}\p{N}]/gu, "").length + 1;
  const pause = /[.!?…]["')\]]*$/.test(word) ? 6 : /[,;:—–-]["')\]]*$/.test(word) ? 3 : 0;
  return { letters, total: letters + pause };
}

/** Spreads the words of `text` over `durationMs`, leaving short pauses after punctuation. */
export function estimateWordTimings(text: string, durationMs: number): WordTiming[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const weights = tokens.map(wordWeight);
  const total = weights.reduce((sum, weight) => sum + weight.total, 0) || 1;
  const unit = durationMs / total;
  let cursor = 0;
  return tokens.map((text, index) => {
    const startMs = Math.round(cursor);
    cursor += weights[index].total * unit;
    return { text, startMs, endMs: Math.round(startMs + weights[index].letters * unit) };
  });
}

export function estimateSpeechMs(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return words ? Math.max(1000, Math.round((words / wordsPerSecond) * 1000)) : 0;
}

type Alignment = { characters: string[]; starts: number[]; ends: number[] };

/** Joins ElevenLabs' character timings into words. */
function wordsFromAlignment({ characters, starts, ends }: Alignment): WordTiming[] {
  const words: WordTiming[] = [];
  let current: WordTiming | null = null;
  characters.forEach((character, index) => {
    if (/^\s*$/.test(character)) {
      if (current) words.push(current);
      current = null;
      return;
    }
    const startMs = Math.round((starts[index] ?? 0) * 1000);
    const endMs = Math.round((ends[index] ?? starts[index] ?? 0) * 1000);
    if (current) {
      current.text += character;
      current.endMs = Math.max(current.endMs, endMs);
    } else current = { text: character, startMs, endMs };
  });
  if (current) words.push(current);
  return words;
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function errorMessage(response: Response) {
  const body = await response.json().catch(() => null);
  return typeof body?.error === "string" ? body.error : `ElevenLabs could not generate audio (HTTP ${response.status}).`;
}

async function generateTimed(text: string, voiceId: string, settings: SpeechSettings): Promise<NarrationClip> {
  const assetId = await sha256(JSON.stringify(["eleven_multilingual_v2-timed", voiceId, text, settings.eleven ?? null]));
  const cached = await readCachedMedia<StoredClip>("speech", assetId);
  if (cached?.words) return { assetId, durationSeconds: cached.durationSeconds, words: cached.words, timed: true };

  const response = await synthesizeElevenVoice(text, voiceId, settings.eleven, true);
  if (!response.ok) throw new Error(await errorMessage(response));
  const { audio, alignment } = await response.json() as { audio: string; alignment: Alignment };
  const bytes = Uint8Array.from(atob(audio), character => character.charCodeAt(0));
  const blob = new Blob([bytes], { type: "audio/mpeg" });
  const decoded = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer());
  if (!(decoded.duration > 0)) throw new Error("The generated clip is empty.");
  const clip: StoredClip = { assetId, durationSeconds: decoded.duration, words: wordsFromAlignment(alignment), timed: true, blob };
  await runMediaTransaction("speech", "readwrite", store => store.put(clip, assetId));
  return { assetId, durationSeconds: clip.durationSeconds, words: clip.words, timed: true };
}

/** Generates (or reuses) the narration of `text`. The audio is saved under `assetId` in the speech store. */
export async function generateNarration(text: string, voiceId: string, settings = defaultSpeechSettings): Promise<NarrationClip> {
  if (isElevenVoice(voiceId)) return generateTimed(text, voiceId, settings);
  const { assetId, durationSeconds } = await generateMessageAudio(text, voiceId, settings);
  return { assetId, durationSeconds, words: estimateWordTimings(text, durationSeconds * 1000), timed: false };
}
