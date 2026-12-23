import type { CutoutMessage } from "./cutout.worker";

/** Download progress from 0 to 1, or null while the photo is being cut out. */
export type CutoutProgress = number | null;

// Kept between photos so the model loads only once per visit.
let worker: Worker | undefined;

export function releaseCutout() {
  worker?.terminate();
  worker = undefined;
}

/** Aborting stops the worker, so the next photo starts with a fresh one. */
export function removeBackground(file: File, signal: AbortSignal, onProgress: (progress: CutoutProgress) => void) {
  return new Promise<Blob>((resolve, reject) => {
    const active = worker ??= new Worker(new URL("./cutout.worker.ts", import.meta.url), { type: "module" });
    const stop = () => {
      releaseCutout();
      reject(signal.reason);
    };
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    active.onmessage = ({ data }: MessageEvent<CutoutMessage>) => {
      if (data.type === "download") return onProgress(data.progress);
      if (data.type === "cut") return onProgress(null);
      signal.removeEventListener("abort", stop);
      if (data.type === "done") resolve(data.blob);
      else reject(new Error(data.message));
    };
    active.onerror = () => {
      signal.removeEventListener("abort", stop);
      releaseCutout();
      reject(new Error("The background remover could not start. Reload the page and try again."));
    };
    active.postMessage(file);
  });
}
