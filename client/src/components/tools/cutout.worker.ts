import * as ort from "onnxruntime-web/webgpu";

/**
 * Finds the subject of a photo with ISNet and returns a transparent PNG. Runs on the graphics chip where
 * WebGPU is available and on the CPU otherwise. The photo never leaves the device.
 */
export type CutoutMessage =
  | { type: "download"; progress: number }
  | { type: "cut" }
  | { type: "done"; blob: Blob }
  | { type: "error"; message: string };

// MIT-licensed weights, pinned so an upstream change can't alter results.
const model = "https://huggingface.co/imgly/isnet-general-onnx/resolve/440dea96dd4a3b06bbbf5abec3e26569dd7ec49f/onnx/model_fp16.onnx";
const modelBytes = 88_152_708;
const side = 1024;

// The runtime starts threads from its own file, so both files are served as they are instead of bundled.
ort.env.wasm.wasmPaths = {
  mjs: new URL("onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs", import.meta.url).href,
  wasm: new URL("onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm", import.meta.url).href,
};
ort.env.logLevel = "error";

const post = (message: CutoutMessage) => self.postMessage(message);

async function loadModel() {
  const cache = await caches.open("cliploom-models").catch(() => null);
  const saved = await cache?.match(model);
  if (saved) return saved.arrayBuffer();
  post({ type: "download", progress: 0 });
  const response = await fetch(model);
  if (!response.ok || !response.body) throw new Error("The AI model could not be downloaded. Check your connection and try again.");
  const bytes = new Uint8Array(modelBytes);
  let loaded = 0;
  const reader = response.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    if (loaded + part.value.length > modelBytes) throw new Error("The AI model download was damaged. Try again.");
    bytes.set(part.value, loaded);
    loaded += part.value.length;
    post({ type: "download", progress: loaded / modelBytes });
  }
  if (loaded !== modelBytes) throw new Error("The AI model download was interrupted. Try again.");
  // Without room to save it, the model still works and downloads again next time.
  await cache?.put(model, new Response(bytes)).catch(() => {});
  return bytes.buffer;
}

let session: ort.InferenceSession | undefined;

async function findSubject(pixels: Float32Array) {
  const run = async (active: ort.InferenceSession) => {
    const output = await active.run({ [active.inputNames[0]]: new ort.Tensor("float32", pixels, [1, 3, side, side]) });
    return await output[active.outputNames[0]].getData() as Float32Array;
  };
  if (session) return run(session);
  const weights = await loadModel();
  post({ type: "cut" });
  if ("gpu" in navigator) {
    try {
      const gpu = await ort.InferenceSession.create(weights, { executionProviders: ["webgpu"] });
      const mask = await run(gpu);
      session = gpu;
      return mask;
    } catch (error) {
      console.warn("WebGPU background removal failed, using the CPU.", error);
    }
  }
  session = await ort.InferenceSession.create(weights, { executionProviders: ["wasm"] });
  return run(session);
}

function draw(width: number, height: number) {
  const context = new OffscreenCanvas(width, height).getContext("2d");
  if (!context) throw new Error("Could not open the image canvas.");
  context.imageSmoothingQuality = "high";
  return context;
}

async function cutOut(file: File) {
  const photo = await createImageBitmap(file).catch(() => {
    throw new Error("This image can't be opened. Try a PNG, JPG or WebP.");
  });
  const { width, height } = photo;
  if (width * height > 50_000_000) throw new Error("Choose an image up to 50 megapixels.");

  const input = draw(side, side);
  // Transparent areas read as black otherwise, which hides dark subjects.
  input.fillStyle = "#fff";
  input.fillRect(0, 0, side, side);
  input.drawImage(photo, 0, 0, side, side);
  const { data } = input.getImageData(0, 0, side, side);
  const area = side * side;
  const pixels = new Float32Array(3 * area);
  for (let i = 0; i < area; i++) for (let channel = 0; channel < 3; channel++)
    pixels[channel * area + i] = data[i * 4 + channel] / 255 - 0.5;

  const subject = await findSubject(pixels);
  let peak = 0;
  for (const value of subject) if (value > peak) peak = value;
  if (peak < 0.2) throw new Error("No clear subject was found in this image. Try one where the subject stands out more.");

  const matte = new ImageData(side, side);
  // Push nearly solid areas to solid and faint haze to clear, keeping soft edges such as hair.
  for (let i = 0; i < area; i++) matte.data[i * 4 + 3] = 255 * (subject[i] / peak - 0.1) / 0.8;
  const mask = draw(side, side);
  mask.putImageData(matte, 0, 0);

  const result = draw(width, height);
  result.drawImage(photo, 0, 0);
  photo.close();
  result.globalCompositeOperation = "destination-in";
  result.drawImage(mask.canvas, 0, 0, width, height);
  return result.canvas.convertToBlob({ type: "image/png" });
}

self.onmessage = async ({ data }: MessageEvent<File>) => {
  try {
    post({ type: "cut" });
    post({ type: "done", blob: await cutOut(data) });
  } catch (error) {
    post({ type: "error", message: error instanceof Error ? error.message : "The background could not be removed." });
  }
};
