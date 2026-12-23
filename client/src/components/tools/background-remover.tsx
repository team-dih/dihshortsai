"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { releaseCutout, removeBackground, type CutoutProgress } from "./cutout";
import { UploadZone } from "./upload-zone";
import { useAsset } from "./use-asset";

const fileSize = (bytes: number) => bytes < 1e6 ? (bytes / 1e3).toFixed(2) + " KB" : (bytes / 1e6).toFixed(2) + " MB";
const pill = "w-full rounded-full text-sm shadow-none before:rounded-full sm:text-sm";
const checkerboard = "bg-muted bg-[repeating-conic-gradient(var(--checker)_0_25%,transparent_0_50%)] bg-size-[16px_16px] [--checker:color-mix(in_srgb,var(--foreground)_6%,transparent)]";

export function BackgroundRemover() {
  const [source, setSource] = useAsset<File>();
  const [result, setResult] = useAsset<Blob>();
  // undefined when idle, otherwise what the worker is doing.
  const [progress, setProgress] = useState<CutoutProgress>();
  const [error, setError] = useState("");
  const job = useRef<AbortController | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => () => {
    job.current?.abort();
    releaseCutout();
  }, []);

  async function start(file?: File) {
    if (!file) return;
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    setSource(file);
    setResult(undefined);
    setError("");
    setProgress(null);
    try {
      const blob = await removeBackground(file, controller.signal, next => {
        if (!controller.signal.aborted) setProgress(next);
      });
      if (!controller.signal.aborted) setResult(blob);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "The background could not be removed.");
    } finally {
      if (job.current === controller) {
        job.current = null;
        setProgress(undefined);
      }
    }
  }
  function reset() {
    job.current?.abort();
    job.current = null;
    setProgress(undefined);
    setSource(undefined);
    setResult(undefined);
    setError("");
  }

  if (!source) return <div className="mx-auto w-full max-w-2xl">
    <UploadZone title="Upload an image to remove its background" formats="PNG, JPG, WebP" accept="image/*" onFile={start} />
  </div>;

  const busy = progress !== undefined;
  const { blob: file, url } = source;
  return <div onDragOver={event => event.preventDefault()} onDrop={event => {
    event.preventDefault();
    void start(event.dataTransfer.files[0]);
  }} className="mx-auto grid w-full max-w-2xl gap-4 text-sm">
    <div className={cn("relative grid aspect-[10/7] place-items-center overflow-hidden rounded-[20px]", checkerboard)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={result?.url ?? url} alt={result ? "Image without its background" : "Original image"}
        className={cn("absolute inset-0 size-full object-contain p-6 transition-opacity", busy && "opacity-30")} />
      {busy && <div role="status" className="relative grid w-64 justify-items-center gap-3 rounded-xl bg-background/90 p-4 text-center">
        {progress === null ? <><Spinner className="size-5" /> Removing the background...</> : <>
          Downloading the AI model · {Math.round(progress * 100)}%
          <Progress value={progress * 100} aria-label="Model download" />
          <span className="text-xs text-muted-foreground">88 MB, only the first time</span>
        </>}
      </div>}
    </div>
    <div className="flex items-center gap-4 rounded-[20px] bg-muted p-5">
      <ImageIcon className="size-8 shrink-0 text-muted-foreground" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{file.name}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{fileSize(file.size)}{result && " → " + fileSize(result.blob.size)}</span>
      </span>
    </div>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div className="mt-2 grid gap-3 sm:grid-cols-2">
      <Button variant="outline" size="xl" className={pill} onClick={reset}><RotateCcw /> {busy ? "Cancel" : "Reset"}</Button>
      {error ? <Button size="xl" className={pill} onClick={() => start(file)}>Try again</Button> :
        result ? <Button size="xl" className={cn(pill, "border-blue-600 bg-blue-600 text-white hover:bg-blue-700")}
          render={<a href={result.url} download={file.name.replace(/\.[^.]+$/, "") + "-no-background.png"} />}><Download /> Download PNG</Button> :
          <Button size="xl" disabled className={cn(pill, "border-blue-600 bg-blue-600 text-white")}><Download /> Download PNG</Button>}
    </div>
    <Button variant="outline" size="xl" className={pill} onClick={() => picker.current?.click()}>Change Image</Button>
    <input ref={picker} hidden type="file" accept="image/*" aria-label="Change image"
      onChange={event => { void start(event.target.files?.[0]); event.target.value = ""; }} />
  </div>;
}
