"use client";

import { captionsSections } from "./editor-sections";

import type { WhisperWebLanguage } from "@remotion/whisper-web";
import { Download, FileUp, Plus, RefreshCw, Sparkles, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { payForDeviceWork } from "@/lib/billing/client";
import { formatCredits, minuteCredits } from "@/lib/pricing";
import { withPlan } from "@/components/pricing-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { readBackgroundFile, saveBackgroundFile } from "@/lib/background-files";
import {
  captionAnimations, captionFonts, captionLines, captionPresets, editLine, formatTimestamp, insertLine, removeLine, resolveCaptionStyle,
  wordsFromSrt, wordsToSrt, newCaptionsSettings,
  type CaptionLine, type CaptionMode, type CaptionPresetId, type CaptionsSettings, type CaptionStyle,
} from "@/lib/captions";
import { textOutline } from "@/lib/text-outline";
import {
  transcribeMedia, transcriptionLanguages, transcriptionQualities, transcriptionStageLabels, transcriptionUnavailable,
  type TranscriptionQuality, type TranscriptionStage,
} from "@/lib/transcribe";
import type { VideoProject } from "@/types/fake_text";
import { EditorLayout } from "./editor-layout";
import { SettingsCard, SettingSlider } from "./choice-settings";
import { ColorInput } from "./color-picker";
import { useCaptionsReel } from "./use-captions-reel";

const descriptions: Record<string, string> = {
  video: "Upload the video to caption. Vertical 9:16 clips fill the frame best.",
  transcript: "Generate word-by-word captions from the speech, then fix any words it got wrong.",
  style: "Pick a look, then fine-tune it.",
};

type EditorProps = {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
};

export function CaptionsEditor({ project, update }: EditorProps) {
  const settings = project.captions ?? newCaptionsSettings();
  const reel = useCaptionsReel(project.name, settings);
  const [active, setActive] = useState(settings.video ? "transcript" : "video");
  const heading = captionsSections.flatMap(section => section.items).find(item => item.id === active)?.label ?? "Video";
  function change(patch: Partial<CaptionsSettings>) {
    update(current => ({ ...current, captions: { ...(current.captions ?? newCaptionsSettings()), ...patch } }));
  }
  return <EditorLayout name={project.name} onRename={name => update(current => ({ ...current, name }))}
    sections={captionsSections} activeItem={active} onSelect={setActive} heading={heading} description={descriptions[active]}
    sectionAction={active === "style" && settings.style && <Button variant="outline" size="sm" onClick={() => change({ style: undefined })}>
      Reset to preset</Button>}
    {...reel}>
    {active === "video" && <VideoPanel settings={settings} onChange={change} onUploaded={() => setActive("transcript")} />}
    {active === "transcript" && <TranscriptPanel settings={settings} onChange={change} onUpload={() => setActive("video")} />}
    {active === "style" && <StylePanel settings={settings} onChange={change} />}
  </EditorLayout>;
}

export type PanelProps = { settings: CaptionsSettings; onChange: (patch: Partial<CaptionsSettings>) => void };

/** Reads a video file's size and length, rejecting files the browser can't play. */
export function readVideo(file: File) {
  const element = document.createElement("video");
  const src = URL.createObjectURL(file);
  return new Promise<{ width: number; height: number; durationSeconds: number }>((resolve, reject) => {
    element.onloadedmetadata = () => {
      const { videoWidth: width, videoHeight: height, duration } = element;
      if (!width || !height) reject(new Error("This file has no video track."));
      else if (!Number.isFinite(duration) || duration <= 0) reject(new Error("The video length could not be read."));
      else resolve({ width, height, durationSeconds: duration });
    };
    element.onerror = () => reject(new Error("This video could not be opened. Try an MP4 or WebM file."));
    element.preload = "metadata";
    element.src = src;
  }).finally(() => URL.revokeObjectURL(src));
}

const maxMinutes = 10;

export function VideoPanel({ settings, onChange, onUploaded }: PanelProps & { onUploaded: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const video = settings.video;

  async function upload(file: File) {
    setError("");
    setBusy(true);
    try {
      const meta = await readVideo(file);
      if (meta.durationSeconds > maxMinutes * 60) throw new Error(`Videos can be up to ${maxMinutes} minutes long.`);
      const id = crypto.randomUUID();
      await saveBackgroundFile(id, file);
      onChange({ video: { id, name: file.name, ...meta }, words: [] });
      onUploaded();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The video could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Input ref={input} hidden type="file" accept="video/*,.mov,.m4v" aria-label="Upload video" onChange={event => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) void upload(file);
    }} />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {video ? <Card framed className="bg-card">
      <CardHeader>
        <CardTitle className="truncate">{video.name}</CardTitle>
        <CardDescription>{formatTimestamp(video.durationSeconds * 1000)} · {video.width} × {video.height}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid gap-2">
          <span className="text-sm font-medium" id="fit-label">Framing</span>
          <SegmentedControl role="radiogroup" aria-labelledby="fit-label">
            {([["cover", "Fill the frame"], ["contain", "Show whole video"]] as const).map(([fit, label]) =>
              <SegmentedControlItem key={fit} role="radio" aria-checked={settings.fit === fit}
                data-checked={settings.fit === fit ? "" : undefined} onClick={() => onChange({ fit })}>{label}</SegmentedControlItem>)}
          </SegmentedControl>
        </div>
        <Button variant="outline" className="justify-self-start" disabled={busy} onClick={() => input.current?.click()}>
          <RefreshCw aria-hidden="true" />{busy ? "Saving…" : "Replace video"}
        </Button>
        <p className="text-xs text-muted-foreground">Replacing the video clears its captions.</p>
      </CardContent>
    </Card> : <button type="button" disabled={busy} onClick={() => input.current?.click()}
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        event.preventDefault();
        const file = event.dataTransfer.files[0];
        if (file) void upload(file);
      }}
      className="grid cursor-pointer place-items-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center outline-none transition-colors hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait">
      <span className="grid size-11 place-items-center rounded-full bg-muted"><Upload className="size-5" aria-hidden="true" /></span>
      <span className="grid gap-1">
        <span className="font-medium">{busy ? "Saving video…" : "Upload a video"}</span>
        <span className="text-sm text-muted-foreground">Drop a file here or click to browse. Up to {maxMinutes} minutes.</span>
      </span>
    </button>}
  </>;
}

export function TranscriptPanel({ settings, onChange, onUpload }: PanelProps & { onUpload: () => void }) {
  const [language, setLanguage] = useState<WhisperWebLanguage>("en");
  const [quality, setQuality] = useState<TranscriptionQuality>("fast");
  const [unsupported, setUnsupported] = useState<string | null>(null);
  const [run, setRun] = useState<{ stage: TranscriptionStage; progress: number } | null>(null);
  const [error, setError] = useState("");
  const srtInput = useRef<HTMLInputElement>(null);
  const video = settings.video;
  const lines = captionLines(settings.words);

  useEffect(() => {
    let active = true;
    transcriptionUnavailable(quality, language).then(reason => { if (active) setUnsupported(reason); }, () => {});
    return () => { active = false; };
  }, [quality, language]);

  async function generate() {
    if (!video || run) return;
    setError("");
    setRun({ stage: "download", progress: 0 });
    try {
      const file = await readBackgroundFile(video.id);
      if (!file) throw new Error("This video is no longer saved in this browser. Upload it again in Video.");
      const words = await transcribeMedia({ file, quality, language, onProgress: (stage, progress) => setRun({ stage, progress }) });
      await payForDeviceWork("captions", video.durationSeconds);
      onChange({ words });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Transcription failed.");
    } finally {
      setRun(null);
    }
  }

  async function importSrt(file: File) {
    setError("");
    try {
      const words = wordsFromSrt(await file.text());
      if (!words.length) throw new Error();
      onChange({ words });
    } catch {
      setError("That file isn’t a readable SRT subtitle file.");
    }
  }

  function exportSrt() {
    const url = URL.createObjectURL(new Blob([wordsToSrt(settings.words)], { type: "application/x-subrip" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = (video?.name.replace(/\.[^.]+$/, "") || "captions") + ".srt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  if (!video) {
    return <Card className="bg-card">
      <CardHeader><CardTitle>No video yet</CardTitle><CardDescription>Upload a video first, then generate its captions here.</CardDescription></CardHeader>
      <CardContent><Button onClick={onUpload}><Upload aria-hidden="true" />Upload a video</Button></CardContent>
    </Card>;
  }

  const qualityItems = (Object.keys(transcriptionQualities) as TranscriptionQuality[])
    .map(value => ({ value, label: `${transcriptionQualities[value].label} · ${transcriptionQualities[value].size}` }));
  return <>
    <SettingsCard title="Generate captions">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2"><Label htmlFor="caption-language">Spoken language</Label>
          <Select items={transcriptionLanguages} value={language} onValueChange={value => setLanguage(value as WhisperWebLanguage)}>
            <SelectTrigger id="caption-language" className="w-full"><SelectValue /></SelectTrigger>
            <SelectPopup>{transcriptionLanguages.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
          </Select></div>
        <div className="grid gap-2"><Label htmlFor="caption-quality">Speech model</Label>
          <Select items={qualityItems} value={quality} onValueChange={value => setQuality(value as TranscriptionQuality)}>
            <SelectTrigger id="caption-quality" className="w-full"><SelectValue /></SelectTrigger>
            <SelectPopup>{qualityItems.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
          </Select></div>
      </div>
      {run ? <div role="status" className="grid gap-2">
        <div className="flex justify-between text-sm"><span>{transcriptionStageLabels[run.stage]}…</span>
          <span className="tabular-nums text-muted-foreground">{Math.round(run.progress * 100)}%</span></div>
        <Progress value={Math.round(run.progress * 100)} aria-label={transcriptionStageLabels[run.stage]} />
      </div> : <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!!unsupported} onClick={() => void withPlan(generate, minuteCredits("captions", video.durationSeconds))}>
          <Sparkles aria-hidden="true" />{settings.words.length ? "Generate again" : "Generate captions"}
        </Button>
        <span className="text-xs text-muted-foreground">Uses {formatCredits(minuteCredits("captions", video.durationSeconds))}. Runs on your device. The model downloads once.</span>
      </div>}
      {unsupported && <p className="text-sm text-muted-foreground">{unsupported}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {settings.words.length > 0 && !run && <p className="text-xs text-muted-foreground">Generating again replaces your edits below.</p>}
    </SettingsCard>

    <div className="flex flex-wrap items-center gap-2">
      <Input ref={srtInput} hidden type="file" accept=".srt,application/x-subrip,text/plain" aria-label="Import SRT file" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void importSrt(file);
      }} />
      <Button variant="outline" size="sm" onClick={() => srtInput.current?.click()}><FileUp aria-hidden="true" />Import SRT</Button>
      <Button variant="outline" size="sm" disabled={!lines.length} onClick={exportSrt}><Download aria-hidden="true" />Export SRT</Button>
      {lines.length > 0 && <span className="ml-auto text-sm text-muted-foreground">{settings.words.length} words</span>}
    </div>

    {lines.length > 0 ? <ol className="grid gap-2" aria-label="Captions">
      {lines.map((line, index) => <li key={`${line.start}-${line.startMs}`}>
        <LineRow line={line} index={index}
          onEdit={text => onChange({ words: text.trim() ? editLine(settings.words, line, text) : removeLine(settings.words, line) })}
          onRemove={() => onChange({ words: removeLine(settings.words, line) })}
          onInsert={() => onChange({ words: insertLine(settings.words, line, video.durationSeconds * 1000) })} />
      </li>)}
    </ol> : !run && <Button variant="outline" className="justify-self-start"
      onClick={() => onChange({ words: insertLine(settings.words, null, video.durationSeconds * 1000) })}>
      <Plus aria-hidden="true" />Write captions by hand</Button>}
  </>;
}

function LineRow({ line, index, onEdit, onRemove, onInsert }: {
  line: CaptionLine; index: number; onEdit: (text: string) => void; onRemove: () => void; onInsert: () => void;
}) {
  const [draft, setDraft] = useState(line.text);
  const [synced, setSynced] = useState(line.text);
  if (synced !== line.text) {
    setSynced(line.text);
    setDraft(line.text);
  }
  const commit = () => { if (draft !== line.text) onEdit(draft); };
  return <div className="group flex items-center gap-2 rounded-lg border border-border bg-card py-1.5 pr-1.5 pl-3">
    <span className="w-24 shrink-0 text-xs tabular-nums text-muted-foreground">{formatTimestamp(line.startMs)} – {formatTimestamp(line.endMs)}</span>
    <Input aria-label={`Caption ${index + 1}`} className="min-w-0 flex-1" value={draft}
      onChange={event => setDraft(event.target.value)} onBlur={commit}
      onKeyDown={event => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(line.text);
      }} />
    <Button variant="ghost" size="icon-sm" aria-label={`Add a caption after caption ${index + 1}`} onClick={onInsert}><Plus aria-hidden="true" /></Button>
    <Button variant="ghost" size="icon-sm" aria-label={`Remove caption ${index + 1}`} onClick={onRemove}><Trash2 aria-hidden="true" /></Button>
  </div>;
}

const modes: { value: CaptionMode; label: string }[] = [
  { value: "highlight", label: "Highlight spoken word" },
  { value: "karaoke", label: "Karaoke fill" },
  { value: "box", label: "Boxed" },
  { value: "word", label: "One word at a time" },
];
const weights = [{ value: 400, label: "Regular" }, { value: 700, label: "Bold" }, { value: 900, label: "Heavy" }];
const colorFields = [["textColor", "Text"], ["accentColor", "Highlight"], ["outlineColor", "Outline"]] as const;

type StyleSettings = Pick<CaptionsSettings, "preset" | "style">;

function StylePanel({ settings, onChange }: PanelProps) {
  return <CaptionStylePanel settings={settings} onChange={onChange} />;
}

/** Caption presets and fine-tuning. `base` is the template's own default applied over every preset. */
export function CaptionStylePanel({ settings, base, onChange }: {
  settings: StyleSettings; base?: Partial<CaptionStyle>; onChange: (patch: Partial<StyleSettings>) => void;
}) {
  const style = resolveCaptionStyle(settings, base);
  const set = (patch: Partial<CaptionStyle>) => onChange({ style: { ...settings.style, ...patch } });
  const fonts = Object.keys(captionFonts).map(font => ({ value: font, label: font }));
  return <>
    <div role="radiogroup" aria-label="Caption presets" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {(Object.keys(captionPresets) as CaptionPresetId[]).map(id => {
        const selected = settings.preset === id;
        return <button key={id} type="button" role="radio" aria-checked={selected}
          onClick={() => onChange({ preset: id, style: undefined })}
          className="grid gap-2 rounded-xl border border-border bg-card p-2 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:border-foreground aria-checked:ring-1 aria-checked:ring-foreground">
          <PresetSwatch style={{ ...captionPresets[id].style, ...base }} />
          <span className="grid gap-0.5 px-1 pb-1">
            <span className="text-sm font-medium">{captionPresets[id].name}{selected && settings.style ? " (edited)" : ""}</span>
            <span className="text-xs leading-4 text-muted-foreground">{captionPresets[id].description}</span>
          </span>
        </button>;
      })}
    </div>

    <SettingsCard title="Text">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2"><Label htmlFor="caption-mode">Highlight style</Label>
          <Select items={modes} value={style.mode} onValueChange={value => set({ mode: value as CaptionMode })}>
            <SelectTrigger id="caption-mode" className="w-full"><SelectValue /></SelectTrigger>
            <SelectPopup>{modes.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
          </Select></div>
        <div className="grid gap-2"><Label htmlFor="caption-font">Font</Label>
          <Select items={fonts} value={style.font} onValueChange={value => set({ font: value as CaptionStyle["font"] })}>
            <SelectTrigger id="caption-font" className="w-full"><SelectValue /></SelectTrigger>
            <SelectPopup>{fonts.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
          </Select></div>
        <div className="grid gap-2"><Label htmlFor="caption-weight">Weight</Label>
          <Select items={weights} value={style.weight} onValueChange={value => set({ weight: Number(value) })}>
            <SelectTrigger id="caption-weight" className="w-full"><SelectValue /></SelectTrigger>
            <SelectPopup>{weights.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
          </Select></div>
      </div>
      <SettingSlider label="Size" value={style.size} min={40} max={180} unit=" px" onChange={size => set({ size })} />
      <SettingSlider label="Outline" value={style.outlineWidth} min={0} max={14} unit=" px" onChange={outlineWidth => set({ outlineWidth })} />
      {style.mode !== "word" && <SettingSlider label="Caption length" value={style.pageMs / 1000} min={0.4} max={3} step={0.1} unit=" s"
        onChange={seconds => set({ pageMs: Math.round(seconds * 1000) })} />}
      <ToggleRow id="caption-uppercase" label="All caps" checked={style.uppercase} onChange={uppercase => set({ uppercase })} />
      <ToggleRow id="caption-glow" label="Glow on spoken word" checked={style.glow} onChange={glow => set({ glow })} />
    </SettingsCard>

    <SettingsCard title="Animation">
      <div className="grid gap-2">
        <span id="caption-animation-label" className="text-sm font-medium">Entrance</span>
        <SegmentedControl role="radiogroup" aria-labelledby="caption-animation-label" className="flex-wrap">
          {captionAnimations.map(item => <SegmentedControlItem key={item.value} role="radio" aria-checked={style.animation === item.value}
            data-checked={style.animation === item.value ? "" : undefined} onClick={() => set({ animation: item.value })}>{item.label}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
      {style.mode !== "word" && <>
        <ToggleRow id="caption-reveal" label="Show words one by one as they’re spoken" checked={style.reveal} onChange={reveal => set({ reveal })} />
        <p className="-mt-3 text-xs leading-5 text-muted-foreground">
          {style.reveal ? "Each word gets the entrance as it appears." : "The whole caption appears at once with the entrance."}
        </p>
      </>}
    </SettingsCard>

    <SettingsCard title="Colors">
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {colorFields.map(([key, label]) => <div key={key} className="flex items-center justify-between gap-2">
          <Label htmlFor={`caption-${key}`}>{label}</Label>
          <ColorInput id={`caption-${key}`} value={style[key].slice(0, 7)} onChange={event => set({ [key]: event.target.value })} />
        </div>)}
        {style.mode === "box" && <div className="flex items-center justify-between gap-2">
          <Label htmlFor="caption-boxColor">Box</Label>
          <ColorInput id="caption-boxColor" value={style.boxColor.slice(0, 7)} onChange={event => set({ boxColor: event.target.value + "b3" })} />
        </div>}
      </div>
    </SettingsCard>

    <SettingsCard title="Position">
      <SettingSlider label="Height on screen" value={style.position} min={12} max={88} unit="%" onChange={position => set({ position })} />
    </SettingsCard>
  </>;
}

export function ToggleRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <div className="flex items-center justify-between gap-3">
    <Label htmlFor={id}>{label}</Label>
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
  </div>;
}

/** A small static sample of a preset, drawn with the same rules as the video. */
function PresetSwatch({ style }: { style: CaptionStyle }) {
  const scale = 0.24;
  const sample = style.mode === "word" ? ["WOW"] : ["this", "is", "so", "good"];
  const active = style.mode === "word" ? 0 : 2;
  const text = (value: string) => style.uppercase ? value.toLocaleUpperCase() : value;
  const outline = textOutline(style.outlineWidth * scale, style.outlineColor);
  const word = (value: string, index: number): CSSProperties => {
    const lit = style.mode === "karaoke" ? index <= active : index === active;
    return {
      color: style.mode !== "box" && lit ? style.accentColor : style.textColor,
      textShadow: [outline !== "none" && outline, style.glow && index === active && `0 0 6px ${style.accentColor}`].filter(Boolean).join(", ") || "none",
      ...(style.mode === "box" && { padding: "0 3px", borderRadius: 4, backgroundColor: index === active ? style.accentColor : "transparent" }),
    };
  };
  return <span aria-hidden="true" className="grid aspect-[16/10] place-items-center overflow-hidden rounded-lg bg-[linear-gradient(160deg,#3a4150,#151821)]">
    <span style={{
      display: "flex", flexWrap: "wrap", justifyContent: "center", gap: style.mode === "box" ? 1 : 5, maxWidth: "90%",
      fontFamily: captionFonts[style.font], fontWeight: style.weight, lineHeight: 1.1,
      fontSize: Math.min(style.size * scale, style.mode === "word" ? 30 : 20),
      ...(style.mode === "box" && { backgroundColor: style.boxColor, borderRadius: 6, padding: "4px 5px" }),
    }}>
      {sample.map((value, index) => <span key={value} style={word(value, index)}>{text(value)}</span>)}
    </span>
  </span>;
}
