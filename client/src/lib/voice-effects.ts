/**
 * Speed and pitch effects applied to generated voice clips in the browser, so changing them never
 * calls the voice provider again. Pure functions on mono samples: no DOM, safe in a worker.
 *
 * - Pitch follows speed (the "sped up" sound): one resample, like playing a record faster.
 * - Pitch set on its own: WSOLA time-stretch to fix the length, then the same resample.
 */

export type VoiceEffect = {
  /** Playback speed, 0.5–2. */
  speed: number;
  /** Pitch shift in semitones; leave it out to let pitch follow speed. */
  pitch?: number;
};

export const effectLimits = { minSpeed: 0.5, maxSpeed: 2, minPitch: -12, maxPitch: 12 };
/** No change, with pitch following speed: moving only the speed gives the "sped up" sound. */
export const neutralEffect: VoiceEffect = { speed: 1 };

export const effectPresets: { label: string; effect: VoiceEffect }[] = [
  { label: "Normal", effect: { speed: 1 } },
  { label: "Sped up", effect: { speed: 1.2 } },
  { label: "Hyper", effect: { speed: 1.4 } },
];

/** Plays at the right speed whatever is saved, so an edited project cannot break the clip. */
function clean(effect?: VoiceEffect): Required<Pick<VoiceEffect, "speed">> & VoiceEffect {
  const speed = Number.isFinite(effect?.speed) ? Math.min(effectLimits.maxSpeed, Math.max(effectLimits.minSpeed, effect!.speed)) : 1;
  const pitch = effect?.pitch === undefined || !Number.isFinite(effect.pitch) ? undefined
    : Math.min(effectLimits.maxPitch, Math.max(effectLimits.minPitch, effect.pitch));
  return { speed: Math.round(speed * 100) / 100, pitch: pitch === undefined ? undefined : Math.round(pitch * 10) / 10 };
}

export const effectSpeed = (effect?: VoiceEffect) => clean(effect).speed;

/** How much higher the voice sounds: 1 leaves it unchanged. */
export function pitchRatio(effect?: VoiceEffect) {
  const { speed, pitch } = clean(effect);
  return pitch === undefined ? speed : 2 ** (pitch / 12);
}

export const isNeutralEffect = (effect?: VoiceEffect) => effectSpeed(effect) === 1 && pitchRatio(effect) === 1;

/**
 * Names a clip with its effect: the asset id alone when there is none. Timelines and the media
 * loader pass these around, so two speakers sharing a clip can still sound different.
 */
export function voiceClipId(assetId: string, effect?: VoiceEffect) {
  if (isNeutralEffect(effect)) return assetId;
  const { speed, pitch } = clean(effect);
  return `${assetId}@${speed}@${pitch ?? "auto"}`;
}

export function parseVoiceClipId(id: string): { assetId: string; effect?: VoiceEffect } {
  const [assetId, speed, pitch] = id.split("@");
  if (speed === undefined) return { assetId };
  return { assetId, effect: clean({ speed: Number(speed), pitch: pitch === "auto" ? undefined : Number(pitch) }) };
}

/** Resamples `input` read `step` samples at a time (step > 1 is faster and higher), with a windowed-sinc low-pass. */
export function resample(input: Float32Array, step: number): Float32Array {
  if (Math.abs(step - 1) < 1e-4) return input;
  const output = new Float32Array(Math.max(1, Math.floor(input.length / step)));
  const cutoff = Math.min(1, 1 / step);
  const half = Math.ceil(8 / cutoff);
  // The kernel depends only on the distance to the read position, so it is tabulated once.
  const resolution = 128;
  const table = new Float32Array(half * resolution + 2);
  for (let index = 0; index < table.length; index++) {
    const x = index / resolution;
    const t = Math.PI * x * cutoff;
    const sinc = x === 0 ? 1 : Math.sin(t) / t;
    const window = x >= half ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * x / half) + 0.08 * Math.cos(2 * Math.PI * x / half);
    table[index] = sinc * window * cutoff;
  }
  const last = input.length - 1;
  for (let index = 0; index < output.length; index++) {
    const center = index * step;
    const from = Math.max(0, Math.ceil(center - half));
    const to = Math.min(last, Math.floor(center + half));
    let sum = 0;
    for (let source = from; source <= to; source++) {
      const position = Math.abs(source - center) * resolution;
      const whole = position | 0;
      const weight = table[whole] + (table[whole + 1] - table[whole]) * (position - whole);
      sum += input[source] * weight;
    }
    output[index] = sum;
  }
  return output;
}

/**
 * WSOLA: rebuilds the clip from overlapping 30 ms frames, each taken where it best continues the
 * last one, so speech gets longer or shorter without changing pitch. `factor` is the new length
 * over the old one.
 */
export function timeStretch(input: Float32Array, factor: number, sampleRate: number): Float32Array {
  if (Math.abs(factor - 1) < 1e-3) return input;
  const hop = Math.max(32, Math.round(sampleRate * 0.015));
  const frame = hop * 2;
  const tolerance = Math.round(sampleRate * 0.01);
  const decimation = 4;
  const outputLength = Math.round(input.length * factor);
  const padded = new Float32Array(input.length + frame + 2 * tolerance);
  padded.set(input);
  const coarse = new Float32Array(Math.floor(padded.length / decimation));
  for (let index = 0; index < coarse.length; index++) {
    const at = index * decimation;
    coarse[index] = (padded[at] + padded[at + 1] + padded[at + 2] + padded[at + 3]) / 4;
  }
  const window = new Float32Array(frame);
  for (let index = 0; index < frame; index++) window[index] = 0.5 - 0.5 * Math.cos(2 * Math.PI * index / frame);

  const output = new Float32Array(outputLength + frame);
  const weights = new Float32Array(outputLength + frame);
  const maxStart = input.length;
  const coarseHop = hop / decimation;
  let previous = 0;
  for (let at = 0, count = 0; at < outputLength; at += hop, count++) {
    let start = 0;
    if (count) {
      const nominal = Math.round(at / factor);
      const target = previous + hop;
      const low = Math.max(0, nominal - tolerance);
      const high = Math.min(maxStart, nominal + tolerance);
      // Coarse search on the decimated signal, then refine around the winner at full rate.
      const targetCoarse = Math.round(target / decimation);
      let best = low;
      let bestScore = -Infinity;
      for (let candidate = Math.ceil(low / decimation); candidate * decimation <= high; candidate++) {
        let dot = 0, energy = 1e-9;
        for (let index = 0; index < coarseHop; index++) {
          const value = coarse[candidate + index];
          dot += value * coarse[targetCoarse + index];
          energy += value * value;
        }
        const score = dot / Math.sqrt(energy);
        if (score > bestScore) { bestScore = score; best = candidate * decimation; }
      }
      start = best;
      bestScore = -Infinity;
      for (let candidate = Math.max(low, best - decimation); candidate <= Math.min(high, best + decimation); candidate++) {
        let dot = 0, energy = 1e-9;
        for (let index = 0; index < hop; index++) {
          const value = padded[candidate + index];
          dot += value * padded[target + index];
          energy += value * value;
        }
        const score = dot / Math.sqrt(energy);
        if (score > bestScore) { bestScore = score; start = candidate; }
      }
    }
    for (let index = 0; index < frame; index++) {
      output[at + index] += padded[start + index] * window[index];
      weights[at + index] += window[index];
    }
    previous = start;
  }
  const result = new Float32Array(outputLength);
  for (let index = 0; index < outputLength; index++) result[index] = weights[index] > 1e-9 ? output[index] / weights[index] : 0;
  return result;
}

/** Applies `effect` to mono samples. The result lasts the original length divided by the speed. */
export function applyVoiceEffect(samples: Float32Array, sampleRate: number, effect?: VoiceEffect): Float32Array {
  const speed = effectSpeed(effect);
  const ratio = pitchRatio(effect);
  // Stretch first so the resample that raises the pitch also brings the length to original / speed.
  return resample(timeStretch(samples, ratio / speed, sampleRate), ratio);
}

/** 16-bit mono WAV. */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let index = 0; index < samples.length; index++) {
    const value = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(44 + index * 2, value < 0 ? value * 0x8000 : value * 0x7fff, true);
  }
  return buffer;
}
