"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { restoreElevenLabs, useElevenLabs } from "@/lib/elevenlabs";
import { generateMessageAudio, voiceoverCredits } from "@/lib/message-audio";
import { defaultSpeechSettings, maxSpeechCharacters, speechPresets, voices } from "@/lib/speech-config";
import type { Tool } from "./catalog";
import { processMedia } from "./process";

// Only Voice Studio renders the voice picker and its tab controls.
const VoiceSelector = dynamic(() => import("@/components/editor/voice-selector").then(mod => mod.VoiceSelector));

const panel = "grid min-w-0 content-start gap-5 rounded-2xl border bg-card p-5 text-sm shadow-sm";
const preview = "max-h-80 w-full rounded-xl bg-muted object-contain";

type Asset<T extends Blob> = { blob: T; url: string };

function useAsset<T extends Blob>() {
  const [asset, setAsset] = useState<Asset<T>>();
  useEffect(() => () => {
    if (asset) URL.revokeObjectURL(asset.url);
  }, [asset]);
  return [asset, (blob?: T) => setAsset(blob && { blob, url: URL.createObjectURL(blob) })] as const;
}

function Result({ asset: { blob, url }, name }: { asset: Asset<Blob>; name: string }) {
  const mime = blob.type.split(";")[0];
  const extension = mime === "audio/mpeg" ? "mp3" : mime === "audio/x-wav" ? "wav" : mime.split("/")[1];
  return <section className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <strong>Export · {(blob.size / 1e6).toFixed(2)} MB</strong>
      <Button render={<a href={url} download={name + "." + extension} />}><Download /> Download {extension.toUpperCase()}</Button>
    </div>
    {blob.type.startsWith("audio") ? <audio controls className="w-full" src={url} /> :
      blob.type.startsWith("video") ? <video controls playsInline className={preview} src={url} /> :
      // eslint-disable-next-line @next/next/no-img-element
      <img className={preview} alt="Transparent cutout" src={url} />}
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

type Size = { width: number; height: number; duration: number; bitrate?: number; corner?: string };

function Settings({ tool, size }: { tool: Tool; size: Size }) {
  const number = (name: string, label: string, value: number, min: number, max: number, step: number | string = 1) =>
    <label className="grid gap-2">{label}
      <Input required type="number" name={name} defaultValue={value} min={min} max={max} step={step} />
    </label>;
  const crop = tool === "video-cropper";
  switch (tool) {
    case "video-trimmer":
      return <>
        {number("start", "Start (seconds)", 0, 0, size.duration, "any")}
        {number("end", "End (seconds)", size.duration, 0, size.duration, "any")}
      </>;
    case "video-compressor":
      return number("bitrate", "Target video bitrate (Mbps)", Math.min(50, Math.max(0.1, Math.floor((size.bitrate ?? 2) * 5) / 10)), 0.1, 50, 0.1);
    case "video-cropper":
    case "video-resizer":
      return <>
        <div className="grid grid-cols-2 gap-3">
          {crop && <>
            {number("left", "Left (px)", 0, 0, size.width - 2)}
            {number("top", "Top (px)", 0, 0, size.height - 2)}
          </>}
          {number("width", "Width (px)", crop ? size.width & ~1 : 1080, 2, crop ? size.width : 4096, 2)}
          {number("height", "Height (px)", crop ? size.height & ~1 : 1920, 2, crop ? size.height : 4096, 2)}
        </div>
        {!crop && <Choice name="fit" label="Frame" options={["Fit with borders", "Fill"]} />}
      </>;
    case "video-converter":
      return <Choice name="format" label="Output format" options={["MP4", "WebM"]} />;
    case "green-screen":
    case "remove-background": {
      const green = tool === "green-screen";
      return <>
        <label className="flex items-center justify-between">Color to remove
          <input type="color" name="key" defaultValue={green ? "#00ff00" : size.corner} />
        </label>
        {number("tolerance", "Color tolerance (0–442)", green ? 150 : 45, 0, 442)}
        {green && <>
          <label className="flex items-center justify-between">Replacement color<input name="replacement" type="color" defaultValue="#18243d" /></label>
          <label className="grid gap-2">Or use a background image<Input nativeInput type="file" name="background" accept="image/*" /></label>
        </>}
      </>;
    }
    default: return <p>WAV · Uncompressed audio</p>;
  }
}

export function MediaTool({ tool }: { tool: Tool }) {
  const image = tool === "remove-background";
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
  const invalid = () => setError("Cannot preview this file. Choose a browser-supported " + (image ? "image." : "video."));
  function choose(next?: File) {
    if (!next || busy || file === next) return;
    setSize(undefined);
    setFile(next);
    setError("");
    setResult(undefined);
  }
  return <>
    <form className={panel} onSubmit={async event => {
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
      <label onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault();
        choose(event.dataTransfer.files[0]);
      }} className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 py-8 text-center hover:bg-muted focus-within:ring-2">
        <Upload className="size-6 text-muted-foreground" />
        <span className="max-w-full truncate font-medium">{file ? "Replace " + file.name : "Choose " + (image ? "an image" : "a video") + " or drop it here"}</span>
        <span className="text-xs text-muted-foreground">Processed on this device</span>
        <input className="sr-only" disabled={busy} type="file" accept={image ? "image/*" : "video/*"}
          onChange={event => { choose(event.target.files?.[0]); event.target.value = ""; }} />
      </label>
      {file && url && <div className="grid min-w-0 gap-6 md:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-2">
          {image ?
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="Original" className={preview} onError={invalid}
              onLoad={({ currentTarget: el }) => {
                const ctx = document.createElement("canvas").getContext("2d")!;
                ctx.drawImage(el, 0, 0);
                const rgb = ctx.getImageData(0, 0, 1, 1).data.slice(0, 3);
                const corner = "#" + Array.from(rgb, n => n.toString(16).padStart(2, "0")).join("");
                setSize({ width: el.naturalWidth, height: el.naturalHeight, duration: 0, corner });
              }} /> :
            <video controls playsInline src={url} className={preview} onError={invalid}
              onLoadedMetadata={({ currentTarget: el }) => {
                if (!el.videoWidth || !Number.isFinite(el.duration)) return invalid();
                setSize({ width: el.videoWidth, height: el.videoHeight, duration: el.duration, bitrate: file.size * 8 / el.duration / 1e6 });
              }} />}
          {size && <p className="text-xs text-muted-foreground">{size.width} × {size.height} · {(file.size / 1e6).toFixed(2)} MB
            {tool === "video-compressor" && " · " + size.bitrate?.toFixed(2) + " Mbps total"}</p>}
        </div>
        {size && <div className="grid content-start gap-4">
          <fieldset className="grid min-w-0 gap-4" disabled={busy}>
            <Settings tool={tool} size={size} />
            <Button type="submit" loading={busy}>{image ? "Remove background" : tool === "video-to-audio" ? "Extract audio" : "Export video"}</Button>
          </fieldset>
          {busy && <>
            <Progress value={progress} aria-label="Export progress" />
            <Button variant="outline" onClick={() => job.current?.abort()}>Cancel · {progress}%</Button>
          </>}
        </div>}
      </div>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </form>
    {result && file && tool === "video-compressor" && result.blob.size >= file.size && <p role="status" className="text-sm">This export is larger than the original. Try a lower bitrate.</p>}
    {result && file && <Result asset={result} name={file.name.replace(/\.[^.]+$/, "") + "-" + tool} />}
  </>;
}
