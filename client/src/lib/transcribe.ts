import type { Caption } from "@remotion/captions";
import type { WhisperWebLanguage, WhisperWebModel } from "@remotion/whisper-web";

import { toWords } from "./captions";

/**
 * On-device speech-to-text with @remotion/whisper-web (whisper.cpp in WebAssembly). Nothing is
 * uploaded: the model downloads once from Hugging Face and is cached in IndexedDB. It needs a
 * cross-origin isolated page (see the COOP/COEP headers in next.config.ts).
 */

export type TranscriptionQuality = "fast" | "accurate";

export const transcriptionQualities: Record<TranscriptionQuality, { label: string; model: "tiny" | "base"; size: string }> = {
  fast: { label: "Fast", model: "tiny", size: "78 MB" },
  accurate: { label: "Accurate", model: "base", size: "148 MB" },
};

export const transcriptionLanguages: { value: WhisperWebLanguage; label: string }[] = [
  { value: "en", label: "English" },
  { value: "auto", label: "Detect automatically" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "it", label: "Italian" },
  { value: "nl", label: "Dutch" },
  { value: "hi", label: "Hindi" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
  { value: "zh", label: "Chinese" },
];

export type TranscriptionStage = "download" | "decode" | "transcribe";

export const transcriptionStageLabels: Record<TranscriptionStage, string> = {
  download: "Downloading the speech model",
  decode: "Reading the audio",
  transcribe: "Transcribing",
};

function modelFor(quality: TranscriptionQuality, language: WhisperWebLanguage): WhisperWebModel {
  const model = transcriptionQualities[quality].model;
  return language === "en" ? `${model}.en` : model;
}

function loadWhisper(): Promise<typeof import("@remotion/whisper-web")> {
  // The Emscripten runtime starts a worker from its own file. Let the browser
  // load the original modules so the bundler never follows that worker cycle.
  const url = "/whisper/dist/esm/index.mjs";
  return import(/* webpackIgnore: true */ url);
}

/** Resolves with a reason when transcription cannot run in this browser. */
export async function transcriptionUnavailable(quality: TranscriptionQuality, language: WhisperWebLanguage) {
  const { canUseWhisperWeb } = await loadWhisper();
  const result = await canUseWhisperWeb(modelFor(quality, language));
  if (result.supported) return null;
  if (result.reason === "not-cross-origin-isolated") {
    return "This browser can’t run the on-device speech model here. Use a recent Chrome, Edge or Firefox, or import an SRT file.";
  }
  if (result.reason === "not-enough-space") return "There isn’t enough free browser storage for the speech model.";
  return result.detailedReason ?? "On-device transcription isn’t supported in this browser.";
}

export async function transcribeMedia({ file, quality, language, onProgress }: {
  file: Blob;
  quality: TranscriptionQuality;
  language: WhisperWebLanguage;
  onProgress: (stage: TranscriptionStage, progress: number) => void;
}): Promise<Caption[]> {
  const whisper = await loadWhisper();
  const model = modelFor(quality, language);
  const unavailable = await transcriptionUnavailable(quality, language);
  if (unavailable) throw new Error(unavailable);

  onProgress("download", 0);
  await whisper.downloadWhisperModel({ model, onProgress: ({ progress }) => onProgress("download", progress) });
  onProgress("decode", 0);
  const channelWaveform = await whisper.resampleTo16Khz({ file, onProgress: progress => onProgress("decode", progress) });
  if (!channelWaveform.some(sample => Math.abs(sample) > 0.002)) throw new Error("This video has no audible speech to caption.");
  onProgress("transcribe", 0);
  const output = await whisper.transcribe({
    channelWaveform, model, language,
    threads: Math.max(1, Math.min(8, navigator.hardwareConcurrency - 1 || 4)),
    onProgress: progress => onProgress("transcribe", progress),
  });
  const words = toWords(whisper.toCaptions({ whisperWebOutput: output }).captions);
  if (!words.length) throw new Error("No speech was found in this video.");
  return words;
}
