import type * as Mediabunny from "mediabunny";
import type { ConversionAudioOptions, ConversionOptions, ConversionVideoOptions, Input, OutputFormat } from "mediabunny";
import type { Tool } from "./catalog";

// Share of the original video bitrate each level keeps.
export const compressionLevels = { Low: 0.7, Medium: 0.45, High: 0.25 };
export type CompressionLevel = keyof typeof compressionLevels;

function compressedBitrate(original: number, level: CompressionLevel) {
  const floor = Math.min(original, 100_000);
  return Math.round(Math.min(50_000_000, Math.max(floor, original * compressionLevels[level])));
}

type TrackBitrates = { video: number; audio: number; audioTarget: number };

/** Expected file size in bytes after both tracks move to their target bitrates. */
export function compressedSize(fileSize: number, duration: number, source: TrackBitrates, level: CompressionLevel) {
  const removed = source.video - compressedBitrate(source.video, level) + source.audio - source.audioTarget;
  return fileSize - removed * duration / 8;
}

async function measureTracks(input: Input): Promise<TrackBitrates> {
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error("No video track found.");
  const video = (await track.computePacketStats()).averageBitrate;
  const sound = await input.getPrimaryAudioTrack();
  if (!sound) return { video, audio: 0, audioTarget: 0 };
  const audio = (await sound.computePacketStats()).averageBitrate;
  // AAC is copied untouched. Anything else becomes AAC, at rates every browser encoder supports.
  return { video, audio, audioTarget: await sound.getCodec() === "aac" ? audio : audio < 128_000 ? 96_000 : 128_000 };
}

export async function measureBitrates(file: Blob) {
  const m = await import("mediabunny");
  const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  try {
    return await measureTracks(input);
  } finally {
    input.dispose();
  }
}

/** Small evenly spaced frames across the video, as image URLs in order. */
export async function* filmstrip(file: Blob, duration: number, count: number) {
  const m = await import("mediabunny");
  const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return;
    const first = await track.getFirstTimestamp();
    const sink = new m.CanvasSink(track, { width: 80, height: 160, fit: "cover", poolSize: 1 });
    const times = Array.from({ length: count }, (_, i) => Math.max(first, (i + 0.5) * duration / count));
    for await (const frame of sink.canvasesAtTimestamps(times)) {
      if (!frame) {
        yield "";
        continue;
      }
      const { canvas } = frame;
      const still = surface(canvas.width, canvas.height);
      still.drawImage(canvas, 0, 0);
      yield still.canvas.toDataURL("image/jpeg", 0.7);
    }
  } finally {
    input.dispose();
  }
}

/**
 * Encoders have a minimum bitrate per frame size and silently overshoot a lower target. Encode a short
 * sample first and shrink the frame until the target is reachable, so the full export runs only once.
 */
async function fitFrame(m: typeof Mediabunny, input: Input, video: ConversionVideoOptions, signal: AbortSignal): Promise<ConversionVideoOptions> {
  const track = await input.getPrimaryVideoTrack();
  if (!track || typeof video.bitrate !== "number") return {};
  const width = await track.getDisplayWidth(), height = await track.getDisplayHeight();
  const first = await track.getFirstTimestamp(), duration = await track.computeDuration() - first;
  const start = first + Math.max(0, duration - 4) / 3;
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  let scale = 1;
  let frame: ConversionVideoOptions = {};
  for (let attempt = 0; attempt < 2; attempt++) {
    const sample = await convert({
      input, format: new m.Mp4OutputFormat(), tracks: "primary", video: { ...video, ...frame },
      audio: { discard: true }, trim: { start, end: start + Math.min(4, duration) },
    }, signal);
    const { video: actual } = await measureBitrates(new Blob([sample]));
    // Short samples run a little high, so allow some slack before giving up resolution.
    if (actual <= video.bitrate * 1.25) break;
    scale = Math.max(0.5, scale * Math.sqrt(video.bitrate / actual));
    frame = { width: even(width * scale), height: even(height * scale), fit: "fill" };
  }
  return frame;
}

async function convert({ format, ...options }: Omit<ConversionOptions, "output" | "video" | "audio"> & {
  format: OutputFormat; video: ConversionVideoOptions; audio: ConversionAudioOptions;
}, signal: AbortSignal, progress?: (n: number) => void) {
  const m = await import("mediabunny");
  const target = new m.BufferTarget();
  const conversion = await m.Conversion.init({ ...options, output: new m.Output({ format, target }), showWarnings: false });
  const { video, audio } = options;
  const discarded = conversion.discardedTracks.filter(({ track }) =>
    !(track.isVideoTrack() ? video.discard : audio.discard));
  if (!conversion.isValid || discarded.length) {
    throw new Error(video.discard ? "No decodable audio track found." : "Unsupported video or audio codec. Try Chrome or a different file.");
  }
  signal.throwIfAborted();
  conversion.onProgress = progress;
  const cancel = () => void conversion.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    await conversion.execute();
  } finally {
    signal.removeEventListener("abort", cancel);
  }
  if (!target.buffer?.byteLength) throw new Error("No output was produced.");
  return target.buffer;
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not open the image canvas.");
  return context;
}

function matches(data: Uint8ClampedArray, i: number, color: number, tolerance: number) {
  return (data[i] - (color >> 16)) ** 2 + (data[i + 1] - ((color >> 8) & 255)) ** 2
    + (data[i + 2] - (color & 255)) ** 2 <= tolerance ** 2;
}

export function replaceColor(pixels: Uint8ClampedArray, backdrop: Uint8ClampedArray, color: number, tolerance: number) {
  for (let i = 0; i < pixels.length; i += 4) {
    if (matches(pixels, i, color, tolerance)) {
      pixels[i] = backdrop[i];
      pixels[i + 1] = backdrop[i + 1];
      pixels[i + 2] = backdrop[i + 2];
    }
  }
}

async function chromaKey(form: FormData, color: number, tolerance: number): Promise<ConversionVideoOptions["process"]> {
  const file = form.get("background");
  const photo = file instanceof File && file.size ? await createImageBitmap(file) : null;
  let ctx: CanvasRenderingContext2D;
  let backdrop: Uint8ClampedArray;
  return sample => {
    const { displayWidth: w, displayHeight: h } = sample;
    if (!ctx) {
      ctx = surface(w, h);
      if (photo) {
        const scale = Math.max(w / photo.width, h / photo.height);
        const width = photo.width * scale, height = photo.height * scale;
        ctx.drawImage(photo, (w - width) / 2, (h - height) / 2, width, height);
        photo.close();
      } else {
        ctx.fillStyle = String(form.get("replacement"));
        ctx.fillRect(0, 0, w, h);
      }
      backdrop = ctx.getImageData(0, 0, w, h).data;
    }
    sample.draw(ctx, 0, 0, w, h);
    const frame = ctx.getImageData(0, 0, w, h);
    replaceColor(frame.data, backdrop, color, tolerance);
    ctx.putImageData(frame, 0, 0);
    return ctx.canvas;
  };
}

export async function processMedia(tool: Tool, file: File, form: FormData, signal: AbortSignal, progress: (n: number) => void) {
  const num = (name: string) => Number(form.get(name));
  const color = parseInt(String(form.get("key")).slice(1), 16);
  const tolerance = num("tolerance");

  const m = await import("mediabunny");
  const audioOnly = tool === "video-to-audio";
  const webm = form.get("format") === "WebM";
  const format = audioOnly ? new m.WavOutputFormat() : webm ? new m.WebMOutputFormat() : new m.Mp4OutputFormat();
  const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  try {
    const video: ConversionVideoOptions = audioOnly ? { discard: true } : { codec: webm ? "vp9" : "avc" };
    let trim;
    if (tool === "video-trimmer") {
      trim = { start: num("start"), end: num("end") };
      if (trim.start >= trim.end) throw new Error("End time must be after start time.");
    }
    if (tool === "video-resizer") {
      video.width = num("width");
      video.height = num("height");
      video.fit = form.get("fit") === "Fill" ? "cover" : "contain";
    }
    if (tool === "video-cropper") {
      const track = await input.getPrimaryVideoTrack();
      const crop = { left: num("left"), top: num("top"), width: num("width"), height: num("height") };
      if (!track || crop.left + crop.width > await track.getDisplayWidth() || crop.top + crop.height > await track.getDisplayHeight())
        throw new Error("Keep the crop inside the original frame.");
      video.crop = crop;
    }
    if (tool === "green-screen") video.process = await chromaKey(form, color, tolerance);
    const audio: ConversionAudioOptions = { codec: audioOnly ? "pcm-s16" : webm ? "opus" : "aac" };
    if (tool === "video-compressor") {
      const level = form.get("level") as CompressionLevel;
      const source = await measureTracks(input);
      if (source.audioTarget !== source.audio) audio.bitrate = source.audioTarget;
      video.bitrate = compressedBitrate(source.video, level);
      video.forceTranscode = true;
      Object.assign(video, await fitFrame(m, input, video, signal));
    }
    const buffer = await convert({ input, format, tracks: "primary", video, trim, audio }, signal, progress);
    if (tool === "video-compressor" && buffer.byteLength >= file.size)
      throw new Error("This video is already about as small as it can get. Compressing it again would make it larger, so keep the original.");
    return new Blob([buffer], { type: audioOnly ? "audio/wav" : webm ? "video/webm" : "video/mp4" });
  } finally {
    input.dispose();
  }
}
