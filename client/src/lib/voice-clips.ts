import { readMessageAudio } from "./message-audio";
import { applyVoiceEffect, encodeWav, isNeutralEffect, parseVoiceClipId, type VoiceEffect } from "./voice-effects";

/**
 * Plays saved voice clips with their speed and pitch effect. The effect is worked out in a worker
 * from the clip already saved in this browser, so changing it costs no voice credits and no
 * network round trip. Results stay in memory while the editor is open.
 */

const sampleRate = 48000;
const cacheLimit = 64 * 1024 * 1024;

type Pending = { resolve: (wav: ArrayBuffer) => void; reject: (error: Error) => void };
let worker: Worker | null = null;
let workerFailed = false;
const jobs = new Map<number, Pending & { samples: Float32Array; effect: VoiceEffect }>();
let nextJob = 0;

function inline(samples: Float32Array, effect: VoiceEffect) {
  return encodeWav(applyVoiceEffect(samples, sampleRate, effect), sampleRate);
}

function effectWorker() {
  if (worker || workerFailed) return worker;
  try {
    worker = new Worker(new URL("./voice-effects.worker.ts", import.meta.url), { type: "module" });
  } catch {
    workerFailed = true;
    return null;
  }
  worker.onmessage = ({ data }: MessageEvent<{ id: number; wav?: ArrayBuffer; error?: string }>) => {
    const job = jobs.get(data.id);
    jobs.delete(data.id);
    if (data.wav) job?.resolve(data.wav);
    else job?.reject(new Error(data.error ?? "The voice effect failed."));
  };
  // If the worker cannot start, finish its jobs here rather than losing the audio.
  worker.onerror = () => {
    workerFailed = true;
    worker?.terminate();
    worker = null;
    for (const job of jobs.values()) {
      try { job.resolve(inline(job.samples, job.effect)); } catch (error) { job.reject(error as Error); }
    }
    jobs.clear();
  };
  return worker;
}

function runEffect(samples: Float32Array, effect: VoiceEffect) {
  const target = effectWorker();
  if (!target) return Promise.resolve(inline(samples, effect));
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const id = nextJob++;
    jobs.set(id, { resolve, reject, samples, effect });
    target.postMessage({ id, samples, sampleRate, effect });
  });
}

async function render(blob: Blob, effect: VoiceEffect) {
  const decoded = await new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(await blob.arrayBuffer());
  const samples = new Float32Array(decoded.length);
  for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
    const data = decoded.getChannelData(channel);
    for (let index = 0; index < data.length; index++) samples[index] += data[index] / decoded.numberOfChannels;
  }
  return new Blob([await runEffect(samples, effect)], { type: "audio/wav" });
}

const rendered = new Map<string, { work: Promise<Blob>; bytes: number }>();
let renderedBytes = 0;

function remember(id: string, work: Promise<Blob>) {
  const entry = { work, bytes: 0 };
  rendered.set(id, entry);
  work.then(blob => {
    if (rendered.get(id) !== entry) return;
    entry.bytes = blob.size;
    renderedBytes += blob.size;
    // Drop the least recently used clips; object URLs already made from them keep working.
    for (const [key, old] of rendered) {
      if (renderedBytes <= cacheLimit || key === id) break;
      rendered.delete(key);
      renderedBytes -= old.bytes;
    }
  }, () => { if (rendered.get(id) === entry) rendered.delete(id); });
}

/** The audio for an id from voiceClipId: the saved clip with its effect, or undefined when the clip is not saved. */
export async function readVoiceClip(id: string): Promise<Blob | undefined> {
  const { assetId, effect } = parseVoiceClipId(id);
  const cached = rendered.get(id);
  if (cached) {
    rendered.delete(id);
    rendered.set(id, cached);
    return cached.work;
  }
  const asset = await readMessageAudio(assetId);
  if (!asset || !effect || isNeutralEffect(effect)) return asset?.blob;
  const existing = rendered.get(id);
  if (existing) return existing.work;
  const work = render(asset.blob, effect);
  remember(id, work);
  return work;
}
