import { isElevenVoice, restoreElevenLabs, synthesizeElevenVoice, useElevenLabs } from "./elevenlabs";
import { defaultSpeechSettings, maxSpeechCharacters, sameSpeechSettings, speechModel, validVoice, type SpeechSettings } from "./speech-config";
import type { MessageAudioRef, VideoProject } from "../types/fake_text";
import { authFetch } from "./supabase-auth";
import { voiceCredits } from "./pricing";
import { readCachedMedia, runMediaTransaction } from "./media-store";

type AudioAsset = MessageAudioRef & { blob: Blob };

const chooseElevenVoice = "Choose an ElevenLabs voice in Participants.";

export function messageAudioHint(text: string, voiceId: string, elevenConnected = false) {
  if (!isElevenVoice(voiceId) && !validVoice(voiceId)) return "Choose a voice in Participants.";
  if (elevenConnected && !isElevenVoice(voiceId)) return chooseElevenVoice;
  if (Array.from(text).length > maxSpeechCharacters) return "Shorten this message to 2,000 characters.";
  return "";
}

/** Credits to voice a text. ElevenLabs voices run on the user's own key, so they are free. */
export const voiceoverCredits = (text: string, voiceId: string) => isElevenVoice(voiceId) ? 0 : voiceCredits(text);

export function readMessageAudio(assetId: string): Promise<AudioAsset | undefined> {
  return readCachedMedia<AudioAsset>("speech", assetId);
}

export function attachMessageAudio(project: VideoProject, id: string, text: string, voiceId: string, audio: MessageAudioRef, settings = defaultSpeechSettings) {
  const message = project.messages.find(item => item.id === id);
  const participant = project.participants.find(person => person.role === message?.senderId);
  const current = participant?.speech ?? project.audio.speech ?? defaultSpeechSettings;
  const changed = isElevenVoice(voiceId) ? JSON.stringify(settings.eleven) !== JSON.stringify(current.eleven) : !sameSpeechSettings(settings, current);
  if (!message || message.image || message.text !== text || participant?.voiceId !== voiceId || changed) return project;
  return { ...project, messages: project.messages.map(item => item === message ? { ...item, audio, audioOutdated: undefined } : item) };
}

async function generate(assetId: string, text: string, voiceId: string, settings: SpeechSettings): Promise<AudioAsset> {
  const cached = await readMessageAudio(assetId);
  if (cached) return cached;
  const response = isElevenVoice(voiceId) ? await synthesizeElevenVoice(text, voiceId, settings.eleven) : await authFetch("/api/speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voiceId, settings }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const fallback = isElevenVoice(voiceId)
      ? `ElevenLabs could not generate audio (HTTP ${response.status}).`
      : "Could not generate audio. Check the server and try again.";
    throw new Error(typeof body?.error === "string" ? body.error : fallback);
  }
  const blob = await response.blob();
  const context = new OfflineAudioContext(1, 1, 48000);
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  if (!(decoded.duration > 0)) throw new Error("The generated clip is empty.");
  const asset = { assetId, durationSeconds: decoded.duration, blob };
  await runMediaTransaction("speech", "readwrite", store => store.put(asset, assetId));
  return asset;
}

const pending = new Map<string, Promise<AudioAsset>>();

export async function generateMessageAudio(text: string, voiceId: string, settings = defaultSpeechSettings, regenerate = false) {
  if (!isElevenVoice(voiceId)) {
    await restoreElevenLabs();
    if (useElevenLabs.getState().connected) throw new Error(chooseElevenVoice);
  }
  const parts = isElevenVoice(voiceId) ? ["eleven_multilingual_v2", voiceId, text] : ["speechify-wav-v1", speechModel, voiceId, text];
  if (!isElevenVoice(voiceId) && !sameSpeechSettings(settings)) parts.push(settings.rate, settings.pitch, settings.volume);
  if (isElevenVoice(voiceId) && settings.eleven) parts.push(JSON.stringify(settings.eleven));
  if (regenerate) parts.push(crypto.randomUUID());
  const signature = JSON.stringify(parts);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));
  const assetId = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const existing = pending.get(assetId);
  if (existing) return existing;
  // Coordinate identical requests across editor tabs when Web Locks is available.
  const work = Promise.resolve(navigator.locks
    ? navigator.locks.request(`speech-${assetId}`, () => generate(assetId, text, voiceId, settings))
    : generate(assetId, text, voiceId, settings));
  pending.set(assetId, work);
  try {
    return await work;
  } finally {
    pending.delete(assetId);
  }
}

