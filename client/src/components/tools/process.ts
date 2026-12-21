import type { ConversionVideoOptions } from "mediabunny";
import type { Tool } from "./catalog";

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

// Flood fill only connected backdrop pixels. Mark on enqueue to visit each pixel once.
export function clearEdges({ data, width, height }: ImageData, color: number, tolerance: number) {
  const queue = new Uint32Array(width * height);
  const seen = new Uint8Array(queue.length);
  let tail = 0;
  function visit(p: number) {
    if (seen[p]) return;
    seen[p] = 1;
    if (data[p * 4 + 3] && !matches(data, p * 4, color, tolerance)) return;
    data[p * 4 + 3] = 0;
    queue[tail++] = p;
  }
  for (let x = 0; x < width; x++) {
    visit(x);
    visit(queue.length - width + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  for (let head = 0; head < tail; head++) {
    const p = queue[head];
    if (p % width) visit(p - 1);
    if (p % width < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p + width < queue.length) visit(p + width);
  }
}

async function cutout(file: File, color: number, tolerance: number) {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  if (width * height > 24_000_000) {
    bitmap.close();
    throw new Error("Choose an image up to 24 megapixels.");
  }
  const ctx = surface(width, height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = ctx.getImageData(0, 0, width, height);
  clearEdges(image, color, tolerance);
  ctx.putImageData(image, 0, 0);
  return new Promise<Blob>((resolve, reject) => ctx.canvas.toBlob(blob =>
    blob ? resolve(blob) : reject(new Error("PNG export failed.")), "image/png"));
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
  if (tool === "remove-background") return cutout(file, color, tolerance);

  const m = await import("mediabunny");
  const audioOnly = tool === "video-to-audio";
  const webm = form.get("format") === "WebM";
  const format = audioOnly ? new m.WavOutputFormat() : webm ? new m.WebMOutputFormat() : new m.Mp4OutputFormat();
  const target = new m.BufferTarget();
  const output = new m.Output({ format, target });
  const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  try {
    const video: ConversionVideoOptions = audioOnly ? { discard: true } : { codec: webm ? "vp9" : "avc" };
    let trim;
    if (tool === "video-trimmer") {
      trim = { start: num("start"), end: num("end") };
      if (trim.start >= trim.end) throw new Error("End time must be after start time.");
    }
    if (tool === "video-compressor") {
      video.bitrate = Math.round(num("bitrate") * 1_000_000);
      video.forceTranscode = true;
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
    const conversion = await m.Conversion.init({
      input, output, tracks: "primary", video, trim, showWarnings: false,
      audio: { codec: audioOnly ? "pcm-s16" : webm ? "opus" : "aac" },
    });
    if (!conversion.isValid || conversion.discardedTracks.some(t => !(audioOnly && t.track.isVideoTrack()))) {
      throw new Error(audioOnly ? "No decodable audio track found." : "Unsupported video or audio codec. Try Chrome or a different file.");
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
    return new Blob([target.buffer], { type: audioOnly ? "audio/wav" : webm ? "video/webm" : "video/mp4" });
  } finally {
    input.dispose();
  }
}
