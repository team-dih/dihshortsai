"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Download, FileVideo, Scissors, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { restoreElevenLabs, useElevenLabs } from "@/lib/elevenlabs";
import { generateMessageAudio, voiceoverCredits } from "@/lib/message-audio";
import { defaultSpeechSettings, maxSpeechCharacters, speechPresets, voices } from "@/lib/speech-config";
import type { Tool } from "./catalog";
import { CropEditor } from "./crop-editor";
import { clock, TrimTimeline } from "./trim-timeline";
import { UploadZone } from "./upload-zone";
import { useAsset, type Asset } from "./use-asset";
import { compressedSize, compressionLevels, measureBitrates, processMedia, type CompressionLevel } from "./process";

// Only Voice Studio renders the voice picker and its tab controls.
const VoiceSelector = dynamic(() => import("@/components/editor/voice-selector").then(mod => mod.VoiceSelector));

const panel = "grid min-w-0 content-start gap-5 rounded-2xl border bg-card p-5 text-sm shadow-sm";
const preview = "max-h-80 w-full rounded-xl bg-muted object-contain";

function Result({ asset: { blob, url }, name, className }: { asset: Asset<Blob>; name: string; className?: string }) {
  const mime = blob.type.split(";")[0];
  const extension = mime === "audio/mpeg" ? "mp3" : mime === "audio/x-wav" ? "wav" : mime.split("/")[1];
  return <section className={cn(panel, className)}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <strong>Export · {(blob.size / 1e6).toFixed(2)} MB</strong>
      <Button render={<a href={url} download={name + "." + extension} />}><Download /> Download {extension.toUpperCase()}</Button>
    </div>
    {blob.type.startsWith("audio") ? <audio controls className="w-full" src={url} /> :
      <video controls playsInline className={preview} src={url} />}
  </section>;
}

function Choice({ label, name, options, initial }: { label: string; name: string; options: string[]; initial?: string }) {
  return <div className="grid gap-2">
    <span>{label}</span>
    <Select name={name} defaultValue={initial ?? options[0]}>
      <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

export function VoiceStudio() {
  const [script, setScript] = useState("");
  const [selected, setSelected] = useState("");
  const connected = useElevenLabs(state => state.connected);
  const first = useElevenLabs(state => state.voices[0]);
  const voice = selected || (connected ? first ? "eleven:" + first.voice_id : "" : voices[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useAsset<Blob>();
  useEffect(() => { void restoreElevenLabs(); }, []);
  const text = script.trim();
  return <>
    <form className={panel} onSubmit={async event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setBusy(true);
      setError("");
      setResult(undefined);
      try {
        const settings = connected ? defaultSpeechSettings : {
          rate: String(form.get("rate")), pitch: String(form.get("pitch")), volume: String(form.get("volume")),
        };
        setResult((await generateMessageAudio(text, voice, settings)).blob);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Voice generation failed.");
      } finally {
        setBusy(false);
      }
    }}>
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        <VoiceSelector value={voice} onChange={setSelected} />
        <label className="grid gap-2">Script
          <Textarea className="min-h-44" placeholder="Write or paste your script..." maxLength={maxSpeechCharacters}
            value={script} onChange={event => setScript(event.target.value)} />
          <span className="text-right text-xs text-muted-foreground">{script.length} / {maxSpeechCharacters}</span>
        </label>
        {!connected && <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(speechPresets).map(([name, options]) =>
            <Choice key={name} name={name} label={name === "rate" ? "Speed" : name === "pitch" ? "Pitch" : "Volume"} options={options} initial="medium" />)}
        </div>}
        <Button type="submit" disabled={!text || !voice} loading={busy}>Generate voiceover · {connected ? "ElevenLabs" : voiceoverCredits(text, voice) + " credits"}</Button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
    {result && <Result asset={result} name="voiceover" />}
  </>;
}

type Size = { width: number; height: number; duration: number };

const megabytes = (bytes: number) => (bytes / 1e6).toFixed(bytes < 1e6 ? 2 : 1) + " MB";

function CompressionSettings({ file, duration }: { file: File; duration: number }) {
  const [level, setLevel] = useState<CompressionLevel>("Medium");
  // undefined while measuring, null when the file could not be measured.
  const [source, setSource] = useState<Awaited<ReturnType<typeof measureBitrates>> | null>();
  useEffect(() => {
    let live = true;
    measureBitrates(file).then(rates => live && setSource(rates), () => live && setSource(null));
    return () => { live = false; };
  }, [file]);
  const expected = source ? compressedSize(file.size, duration, source, level) : undefined;
  const saved = expected === undefined ? 0 : Math.round((1 - expected / file.size) * 100);
  return <>
    <div className="grid gap-2">
      <span>Compression level</span>
      <SegmentedControl role="radiogroup" aria-label="Compression level" className="w-full">
        {(Object.keys(compressionLevels) as CompressionLevel[]).map(option =>
          <SegmentedControlItem key={option} role="radio" aria-checked={level === option} className="flex-1"
            data-checked={level === option ? "" : undefined} onClick={() => setLevel(option)}>{option}</SegmentedControlItem>)}
      </SegmentedControl>
      <input type="hidden" name="level" value={level} />
      <p className="text-xs text-muted-foreground">Higher compression makes a smaller file with lower quality.</p>
    </div>
    <div className="grid gap-1" aria-live="polite">
      <span className="text-muted-foreground">Expected size</span>
      {expected === undefined ? <span>{source === undefined ? "Estimating..." : "Not available for this file"}</span> :
        <span><span className="text-2xl font-medium tracking-tight tabular-nums">~{megabytes(expected)}</span>
          <span className="ml-2 text-muted-foreground">{saved > 0 ? saved + "% smaller" : "Already as small as it can get"}</span></span>}
    </div>
  </>;
}

function Settings({ tool, size, file, video }: { tool: Tool; size: Size; file: File; video: RefObject<HTMLVideoElement | null> }) {
  const number = (name: string, label: string, value: number, min: number, max: number, step: number | string = 1) =>
    <label className="grid gap-2">{label}
      <Input required type="number" name={name} defaultValue={value} min={min} max={max} step={step} />
    </label>;
  switch (tool) {
    case "video-trimmer":
      return <TrimTimeline file={file} duration={size.duration} video={video} />;
    case "video-compressor":
      return <CompressionSettings file={file} duration={size.duration} />;
    case "video-resizer":
      return <>
        <div className="grid grid-cols-2 gap-3">
          {number("width", "Width (px)", 1080, 2, 4096, 2)}
          {number("height", "Height (px)", 1920, 2, 4096, 2)}
        </div>
        <Choice name="fit" label="Frame" options={["Fit with borders", "Fill"]} />
      </>;
    case "video-converter":
      return <Choice name="format" label="Output format" options={["MP4", "WebM"]} />;
    case "green-screen":
      return <>
        <label className="flex items-center justify-between">Color to remove
          <input type="color" name="key" defaultValue="#00ff00" />
        </label>
        {number("tolerance", "Color tolerance (0–442)", 150, 0, 442)}
        <label className="flex items-center justify-between">Replacement color<input name="replacement" type="color" defaultValue="#18243d" /></label>
        <label className="grid gap-2">Or use a background image<Input nativeInput type="file" name="background" accept="image/*" /></label>
      </>;
    default: return <p>WAV · Uncompressed audio</p>;
  }
}

const uploadGoals: Partial<Record<Tool, string>> = {
  "video-compressor": "compress",
  "video-trimmer": "trim",
  "video-cropper": "crop",
  "video-to-audio": "extract its audio",
  "video-resizer": "resize",
  "video-converter": "convert",
  "green-screen": "replace its green screen",
};

export function MediaTool({ tool }: { tool: Tool }) {
  const trimmer = tool === "video-trimmer";
  const cropper = tool === "video-cropper";
  const video = useRef<HTMLVideoElement>(null);
  const [source, setFile] = useAsset<File>();
  const file = source?.blob;
  const url = source?.url;
  const [size, setSize] = useState<Size>();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number>();
  const [result, setResult] = useAsset<Blob>();
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);
  const busy = progress !== undefined;
  const invalid = () => setError("Cannot preview this file. Choose a browser-supported video.");
  function measure(el: HTMLVideoElement) {
    if (!el.videoWidth || !Number.isFinite(el.duration)) return invalid();
    setSize({ width: el.videoWidth, height: el.videoHeight, duration: el.duration });
  }
  function choose(next?: File) {
    if (!next || busy || file === next) return;
    setSize(undefined);
    setFile(next);
    setError("");
    setResult(undefined);
  }
  return <>
    <form className={file && cropper ? "min-w-0" : file && !trimmer ? panel : "mx-auto grid w-full max-w-2xl gap-6 text-sm"} onSubmit={async event => {
      event.preventDefault();
      if (!file || busy) return;
      const form = new FormData(event.currentTarget);
      const controller = new AbortController();
      job.current = controller;
      setProgress(0);
      setError("");
      setResult(undefined);
      try {
        const output = await processMedia(tool, file, form, controller.signal, n => setProgress(Math.round(n * 100)));
        if (!controller.signal.aborted) setResult(output);
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Export failed.");
      } finally {
        setProgress(undefined);
        job.current = null;
      }
    }}>
      {file && url && cropper ? <CropEditor key={url} file={file} url={url} frame={size} progress={progress} error={error}
        onFile={choose} onReady={measure} onInvalid={invalid} onCancel={() => job.current?.abort()} /> : <>
      {!file ? <UploadZone title={"Upload a video to " + uploadGoals[tool]} formats="MP4, MOV, MKV, WebM" accept="video/*" onFile={choose} /> :
      <label onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault();
        choose(event.dataTransfer.files[0]);
      }} className={cn("flex cursor-pointer items-center border border-dashed border-foreground/15 bg-muted transition-colors hover:border-foreground/30 focus-within:ring-2",
        trimmer ? "gap-4 rounded-[20px] border-transparent p-5" : "gap-3 rounded-xl px-4 py-3")}>
        {trimmer ? <>
          <FileVideo className="size-8 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-medium break-words">{file.name}</span>
            <span className="text-xs text-muted-foreground">{megabytes(file.size)}{size && " • " + clock(size.duration)}</span>
          </span>
          <span className="shrink-0 rounded-full border border-foreground/10 px-3 py-1.5 font-medium">Change File</span>
        </> : <>
          <Upload className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
          <span className="text-muted-foreground">Replace</span>
        </>}
        <input className="sr-only" disabled={busy} type="file" accept="video/*"
          onChange={event => { choose(event.target.files?.[0]); event.target.value = ""; }} />
      </label>}
      {file && url && <div className={cn("grid min-w-0 gap-6", !trimmer && "md:grid-cols-[1fr_18rem]")}>
        <div className="min-w-0 space-y-2">
          <video ref={video} controls playsInline src={url} className={trimmer ? "aspect-video w-full rounded-[20px] bg-black object-contain" : preview} onError={invalid}
            onLoadedMetadata={event => measure(event.currentTarget)} />
          {size && !trimmer && <p className="text-xs text-muted-foreground">{size.width} × {size.height} · {(file.size / 1e6).toFixed(2)} MB</p>}
        </div>
        {size && <div className="grid content-start gap-4">
          <fieldset className="grid min-w-0 gap-4" disabled={busy}>
            <Settings tool={tool} size={size} file={file} video={video} />
            {trimmer ?
              <Button type="submit" size="xl" loading={busy} className="mt-2 w-full rounded-full border-blue-600 bg-blue-600 text-sm text-white shadow-none before:rounded-full hover:bg-blue-700 sm:text-sm">
                <Scissors /> Trim Video
              </Button> :
              <Button type="submit" loading={busy}>{tool === "video-to-audio" ? "Extract audio" : "Export video"}</Button>}
          </fieldset>
          {busy && <>
            <Progress value={progress} aria-label="Export progress" />
            <Button variant="outline" onClick={() => job.current?.abort()}>Cancel · {progress}%</Button>
          </>}
        </div>}
      </div>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      </>}
    </form>
    {result && file && <Result asset={result} name={file.name.replace(/\.[^.]+$/, "") + "-" + tool} className={trimmer ? "mx-auto w-full max-w-2xl" : undefined} />}
  </>;
}
