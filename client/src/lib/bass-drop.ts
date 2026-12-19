import { encodeWav } from "./voice-effects";

/**
 * The "bass boost" hit between ranking entries: a distorted sub-bass sweep with a short click on
 * top. It is synthesized once in the browser, so there is no audio file to ship or license.
 */

const sampleRate = 44100;
const seconds = 1.6;

let made: Promise<string> | undefined;

async function synthesize() {
  const context = new OfflineAudioContext(1, Math.ceil(sampleRate * seconds), sampleRate);

  // A sine that drops from 140 Hz to 34 Hz: the "boom" felt in the chest.
  const sweep = context.createOscillator();
  sweep.type = "sine";
  sweep.frequency.setValueAtTime(140, 0);
  sweep.frequency.exponentialRampToValueAtTime(34, 0.9);

  // Soft clipping makes it loud and gritty, like a bass-boosted clip.
  const drive = context.createWaveShaper();
  const curve = new Float32Array(2048);
  for (let index = 0; index < curve.length; index++) {
    const x = (index / (curve.length - 1)) * 2 - 1;
    curve[index] = Math.tanh(x * 3.2) / Math.tanh(3.2);
  }
  drive.curve = curve;

  const body = context.createGain();
  body.gain.setValueAtTime(0, 0);
  body.gain.linearRampToValueAtTime(1, 0.008);
  body.gain.setValueAtTime(1, 0.25);
  body.gain.exponentialRampToValueAtTime(0.001, seconds);
  sweep.connect(drive).connect(body).connect(context.destination);

  // A short filtered noise burst for the attack.
  const noise = context.createBuffer(1, Math.ceil(sampleRate * 0.08), sampleRate);
  const data = noise.getChannelData(0);
  for (let index = 0; index < data.length; index++) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) ** 2;
  const click = context.createBufferSource();
  click.buffer = noise;
  const lowpass = context.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 1800;
  const clickGain = context.createGain();
  clickGain.gain.value = 0.5;
  click.connect(lowpass).connect(clickGain).connect(context.destination);

  sweep.start(0);
  sweep.stop(seconds);
  click.start(0);
  const rendered = await context.startRendering();
  const samples = rendered.getChannelData(0).map(sample => sample * 0.9);
  return URL.createObjectURL(new Blob([encodeWav(samples, sampleRate)], { type: "audio/wav" }));
}

/** An object URL for the bass drop, made once per page. */
export function bassDropUrl() {
  made ??= synthesize().catch(error => {
    made = undefined;
    throw error;
  });
  return made;
}
