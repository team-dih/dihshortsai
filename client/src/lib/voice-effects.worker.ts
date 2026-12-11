import { applyVoiceEffect, encodeWav, type VoiceEffect } from "./voice-effects";

type Job = { id: number; samples: Float32Array; sampleRate: number; effect: VoiceEffect };

self.onmessage = ({ data }: MessageEvent<Job>) => {
  try {
    const wav = encodeWav(applyVoiceEffect(data.samples, data.sampleRate, data.effect), data.sampleRate);
    self.postMessage({ id: data.id, wav }, { transfer: [wav] });
  } catch (error) {
    self.postMessage({ id: data.id, error: error instanceof Error ? error.message : "The voice effect failed." });
  }
};
