"use client";

import { ArrowDown, ArrowUp, RefreshCw, Sparkles, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { withPlan } from "@/components/pricing-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { displayFonts } from "@/fonts/display-fonts";
import { saveBackgroundFile } from "@/lib/background-files";
import { formatTimestamp } from "@/lib/captions";
import { isElevenVoice, restoreElevenLabs, useElevenLabs } from "@/lib/elevenlabs";
import { voiceoverCredits } from "@/lib/message-audio";
import { generateNarration } from "@/lib/narration";
import { formatCredits } from "@/lib/pricing";
import { defaultSpeechSettings, validVoice } from "@/lib/speech-config";
import {
  layoutOptions, newTopListItem, newTopListSettings, playOrder, rankCounts, rankScript, resolveTopListStyle, topListFonts, topListSegments,
  type TopListFont, type TopListItem, type TopListLayout, type TopListSettings, type TopListStyle,
} from "@/lib/top-list";
import type { BackgroundClip, VideoProject } from "@/types/fake_text";
import { BackgroundPanel } from "./background-panel";
import { readVideo, ToggleRow } from "./captions-editor";
import { SettingSlider, SettingsCard } from "./choice-settings";
import { ColorInput } from "./color-picker";
import { DeliverySettings } from "./delivery-settings";
import { EditorLayout } from "./editor-layout";
import { topListSections } from "./editor-sections";
import { ElevenLabsSettings } from "./elevenlabs-settings";
import { MusicSettings } from "./reddit-narration";
import { useTopListReel } from "./use-top-list-reel";
import { VoiceSelector } from "./voice-selector";

const descriptions: Record<string, string> = {
  clips: "Upload a clip for every spot. Short, punchy clips of 4–8 seconds keep viewers watching to #1.",
  title: "The hook at the top of the screen. It stays up for the whole video.",
  layout: "How each clip sits in the vertical frame.",
  style: "Fonts, colors and how the ranked list looks.",
  voiceover: "An AI voice reads the title and calls out each number, with a bass drop between clips.",
};

type EditorProps = {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
  backgrounds?: BackgroundClip[];
  backgroundListFailed?: boolean;
};

type Change = (update: (settings: TopListSettings) => TopListSettings) => void;

export function TopListEditor({ project, update, backgrounds, backgroundListFailed }: EditorProps) {
  const settings = project.topList ?? newTopListSettings();
  const background = "crop" in project.background ? project.background : null;
  const waitingForBackground = settings.layout === "split" && !background;
  const reel = useTopListReel(project.name, settings, background, waitingForBackground);
  const [active, setActive] = useState("clips");
  const backgroundUpload = useRef<HTMLInputElement>(null);
  const heading = topListSections.flatMap<{ id: string; label: string }>(section => [...section.items]).find(item => item.id === active)?.label ?? "Clips";
  const change: Change = edit => update(current => ({ ...current, topList: edit(current.topList ?? newTopListSettings()) }));
  const patch = (value: Partial<TopListSettings>) => change(current => ({ ...current, ...value }));

  return <EditorLayout name={project.name} onRename={name => update(current => ({ ...current, name }))}
    sections={topListSections} activeItem={active} onSelect={setActive} heading={heading} description={descriptions[active]}
    sectionAction={active === "style" && settings.style
      ? <Button variant="outline" size="sm" onClick={() => patch({ style: undefined })}>Reset style</Button>
      : active === "layout" && settings.layout === "split"
      ? <Button size="sm" variant="outline" onClick={() => backgroundUpload.current?.click()}><Upload aria-hidden="true" /> Upload gameplay</Button>
      : null}
    {...reel}
    status={waitingForBackground ? "Pick the gameplay for the bottom half in Layout." : reel.status}>
    {active === "clips" && <ClipsPanel settings={settings} change={change} />}
    {active === "title" && <TitlePanel settings={settings} patch={patch} />}
    {active === "layout" && <>
      <LayoutPanel settings={settings} patch={patch} />
      {settings.layout === "split" && <>
        <h2 className="pt-2 text-base font-semibold">Gameplay</h2>
        <BackgroundPanel background={project.background} clips={backgrounds} libraryUnavailable={backgroundListFailed}
          uploadInput={backgroundUpload} onChange={background => update(current => ({ ...current, background }))} />
      </>}
    </>}
    {active === "style" && <StylePanel settings={settings} patch={patch} />}
    {active === "voiceover" && <VoiceoverPanel settings={settings} change={change} />}
  </EditorLayout>;
}

/* ---------------------------------- Clips --------------------------------- */

const maxClipMinutes = 3;

function ClipsPanel({ settings, change }: { settings: TopListSettings; change: Change }) {
  const entries = playOrder(settings);

  function setCount(count: number) {
    change(current => {
      const items = [...current.items];
      while (items.length < count) items.push(newTopListItem());
      return { ...current, count, title: retitle(current.title, current.count, count), items };
    });
  }
  function setItem(rank: number, value: Partial<TopListItem>) {
    change(current => {
      const items = [...current.items];
      while (items.length < rank) items.push(newTopListItem());
      items[rank - 1] = { ...items[rank - 1], ...value };
      return { ...current, items };
    });
  }
  /** Swaps two ranks, clips and labels together. */
  function swap(a: number, b: number) {
    change(current => {
      const items = [...current.items];
      [items[a - 1], items[b - 1]] = [items[b - 1], items[a - 1]];
      return { ...current, items };
    });
  }

  return <>
    <SettingsCard title="List">
      <div className="grid gap-2">
        <span id="rank-count" className="text-sm font-medium">Number of spots</span>
        <SegmentedControl role="radiogroup" aria-labelledby="rank-count" className="flex-wrap">
          {rankCounts.map(count => <SegmentedControlItem key={count} role="radio" aria-checked={settings.count === count}
            data-checked={settings.count === count ? "" : undefined} onClick={() => setCount(count)}>Top {count}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
      <div className="grid gap-2">
        <span id="rank-order" className="text-sm font-medium">Order</span>
        <SegmentedControl role="radiogroup" aria-labelledby="rank-order">
          {([["countdown", `Count down, #1 last`], ["countup", "Count up, #1 first"]] as const).map(([order, label]) =>
            <SegmentedControlItem key={order} role="radio" aria-checked={settings.order === order}
              data-checked={settings.order === order ? "" : undefined} onClick={() => change(current => ({ ...current, order }))}>{label}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
    </SettingsCard>

    <ol className="grid gap-3" aria-label="Ranked clips, in play order">
      {entries.map(({ rank, item }, index) => <li key={item.id}>
        <EntryCard rank={rank} item={item} onChange={value => setItem(rank, value)}
          onUp={index > 0 ? () => swap(rank, entries[index - 1].rank) : undefined}
          onDown={index < entries.length - 1 ? () => swap(rank, entries[index + 1].rank) : undefined} />
      </li>)}
    </ol>
  </>;
}

/** Keeps "Top 5" in the title in step with the number of spots. */
function retitle(title: string, from: number, to: number) {
  return title.replace(new RegExp(`\\b(top)(\\s*)${from}\\b`, "i"), (_, word: string, space: string) => `${word}${space}${to}`);
}

function EntryCard({ rank, item, onChange, onUp, onDown }: {
  rank: number; item: TopListItem; onChange: (value: Partial<TopListItem>) => void; onUp?: () => void; onDown?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const video = item.video;
  const end = video ? (item.trimEnd > item.trimStart ? Math.min(item.trimEnd, video.durationSeconds) : video.durationSeconds) : 0;

  async function upload(file: File) {
    setError("");
    setBusy(true);
    try {
      const meta = await readVideo(file);
      if (meta.durationSeconds > maxClipMinutes * 60) throw new Error(`Clips can be up to ${maxClipMinutes} minutes long. Trim it first.`);
      const id = crypto.randomUUID();
      await saveBackgroundFile(id, file);
      const round = (seconds: number) => Math.round(seconds * 10) / 10;
      onChange({ video: { id, name: file.name, ...meta }, trimStart: 0, trimEnd: round(Math.min(meta.durationSeconds, 8)) });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The clip could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <Card framed className="bg-card">
    <CardContent className="grid gap-4 py-4">
      <Input ref={input} hidden type="file" accept="video/*,.mov,.m4v,.mkv" aria-label={`Upload clip for number ${rank}`} onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void upload(file);
      }} />
      <div className="flex items-center gap-2">
        <span className="grid h-9 min-w-11 shrink-0 place-items-center rounded-lg bg-foreground px-2 text-sm font-semibold text-background tabular-nums">#{rank}</span>
        <Input aria-label={`Label for number ${rank}`} placeholder={`What's #${rank}?`} value={item.label} className="min-w-0 flex-1"
          onChange={event => onChange({ label: event.target.value })} />
        <Button variant="ghost" size="icon-sm" disabled={!onUp} onClick={onUp} aria-label={`Move number ${rank} earlier`}><ArrowUp aria-hidden="true" /></Button>
        <Button variant="ghost" size="icon-sm" disabled={!onDown} onClick={onDown} aria-label={`Move number ${rank} later`}><ArrowDown aria-hidden="true" /></Button>
      </div>

      {video ? <div className="grid gap-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate text-muted-foreground">{video.name} · {formatTimestamp(video.durationSeconds * 1000)}</span>
          <span className="flex shrink-0 gap-1">
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => input.current?.click()}><RefreshCw aria-hidden="true" />{busy ? "Saving…" : "Replace"}</Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Remove clip for number ${rank}`} onClick={() => onChange({ video: undefined })}><Trash2 aria-hidden="true" /></Button>
          </span>
        </div>
        <div className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm font-medium">
            <span>Trim</span>
            <span className="tabular-nums text-muted-foreground">{formatTimestamp(item.trimStart * 1000)} – {formatTimestamp(end * 1000)} · {(end - item.trimStart).toFixed(1)} s</span>
          </div>
          <Slider value={[item.trimStart, end]} min={0} max={Math.round(video.durationSeconds * 10) / 10} step={0.1} minStepsBetweenValues={5}
            className="[&>div]:min-h-7" getAriaLabel={index => index ? "Clip end" : "Clip start"}
            getAriaValueText={(_, value) => `${value.toFixed(1)} seconds`}
            onValueChange={value => {
              const [trimStart, trimEnd] = Array.isArray(value) ? value : [value, end];
              onChange({ trimStart, trimEnd });
            }} />
        </div>
        <ToggleRow id={`clip-mute-${item.id}`} label="Mute this clip's sound" checked={item.muted} onChange={muted => onChange({ muted })} />
      </div> : <button type="button" disabled={busy} onClick={() => input.current?.click()}
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void upload(file);
        }}
        className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-border px-4 py-4 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-wait">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted"><Upload className="size-4" aria-hidden="true" /></span>
        <span className="grid gap-0.5">
          <span className="text-sm font-medium">{busy ? "Saving clip…" : `Upload clip #${rank}`}</span>
          <span className="text-xs text-muted-foreground">Drop a video here or click to browse.</span>
        </span>
      </button>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="grid gap-2">
        <Label htmlFor={`voiceover-${item.id}`}>Voiceover line</Label>
        <Input id={`voiceover-${item.id}`} value={item.voiceover} placeholder={rankScript(rank, { ...item, voiceover: "" })}
          onChange={event => onChange({ voiceover: event.target.value })} />
      </div>
    </CardContent>
  </Card>;
}

/* ---------------------------------- Title --------------------------------- */

const titleIdeas = [
  "Top 5 most satisfying moments ever",
  "Top 5 times people got instant karma",
  "Top 5 craziest Minecraft clutches",
  "Top 5 moments you won't believe weren't edited",
];

function TitlePanel({ settings, patch }: { settings: TopListSettings; patch: (value: Partial<TopListSettings>) => void }) {
  const ideas = titleIdeas.map(idea => idea.replace(/Top 5/, `Top ${settings.count}`));
  return <SettingsCard title="Title">
    <div className="grid gap-2">
      <Label htmlFor="top-title">Title text</Label>
      <Textarea id="top-title" rows={3} value={settings.title} onChange={event => patch({ title: event.target.value })} />
      <p className="text-xs text-muted-foreground">Long titles wrap on their own. Press Enter to choose where a line breaks.</p>
    </div>
    <div className="grid gap-2">
      <span className="text-sm font-medium">Ideas</span>
      <div className="flex flex-wrap gap-2">
        {ideas.map(idea => <Button key={idea} variant="outline" size="sm" onClick={() => patch({ title: idea })}>{idea}</Button>)}
      </div>
    </div>
  </SettingsCard>;
}

/* --------------------------------- Layout --------------------------------- */

/** A small drawing of each layout. */
function LayoutDiagram({ layout }: { layout: TopListLayout }) {
  const lines = <span className="absolute inset-x-[14%] top-[9%] grid gap-[6%]">
    <span className="h-1.5 rounded-full bg-white" />
    <span className="h-1 w-2/3 rounded-full bg-white/70" />
    <span className="h-1 w-1/2 rounded-full bg-white/70" />
    <span className="h-1 w-3/5 rounded-full bg-white/70" />
  </span>;
  return <span aria-hidden="true" className="relative mx-auto block aspect-9/16 w-16 overflow-hidden rounded-md bg-[#1b1e26] ring-1 ring-foreground/10">
    {layout === "full" && <span className="absolute inset-0 bg-linear-to-br from-[#4b6cb7] to-[#182848]" />}
    {layout === "blur" && <>
      <span className="absolute inset-0 bg-linear-to-br from-[#4b6cb7]/60 to-[#182848]/60 blur-[2px]" />
      <span className="absolute inset-x-[6%] top-[48%] bottom-[8%] rounded-[4px] bg-linear-to-br from-[#4b6cb7] to-[#182848] ring-1 ring-white/30" />
    </>}
    {layout === "split" && <>
      <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-br from-[#4b6cb7] to-[#182848]" />
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-br from-[#5d9b46] to-[#3b2a1c]" />
    </>}
    {lines}
  </span>;
}

function LayoutPanel({ settings, patch }: { settings: TopListSettings; patch: (value: Partial<TopListSettings>) => void }) {
  return <>
    <div role="radiogroup" aria-label="Video layout" className="grid grid-cols-3 gap-3">
      {layoutOptions.map(option => <button key={option.value} type="button" role="radio" aria-checked={settings.layout === option.value}
        onClick={() => patch({ layout: option.value })}
        className="grid content-start gap-2 rounded-xl border border-border bg-card p-3 text-left outline-none transition-colors hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:border-foreground aria-checked:ring-1 aria-checked:ring-foreground">
        <LayoutDiagram layout={option.value} />
        <span className="text-sm font-medium">{option.label}</span>
        <span className="text-xs leading-4 text-muted-foreground">{option.description}</span>
      </button>)}
    </div>
    {settings.layout === "blur" && <SettingsCard title="Background">
      <SettingSlider label="Blur" value={settings.blur} min={0} max={80} unit=" px" onChange={blur => patch({ blur })} />
    </SettingsCard>}
  </>;
}

/* ---------------------------------- Style --------------------------------- */

function ColorRow({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <div className="flex items-center justify-between gap-2">
    <Label htmlFor={id}>{label}</Label>
    <ColorInput id={id} value={value.slice(0, 7)} onChange={event => onChange(event.target.value)} />
  </div>;
}

function Choice<T extends string>({ id, label, value, options, onChange }: {
  id: string; label: string; value: T; options: readonly (readonly [T, ReactNode])[]; onChange: (value: T) => void;
}) {
  return <div className="grid gap-2">
    <span id={id} className="text-sm font-medium">{label}</span>
    <SegmentedControl role="radiogroup" aria-labelledby={id}>
      {options.map(([option, text]) => <SegmentedControlItem key={option} role="radio" aria-checked={value === option}
        data-checked={value === option ? "" : undefined} onClick={() => onChange(option)}>{text}</SegmentedControlItem>)}
    </SegmentedControl>
  </div>;
}

function StylePanel({ settings, patch }: { settings: TopListSettings; patch: (value: Partial<TopListSettings>) => void }) {
  const style = resolveTopListStyle(settings);
  const set = (value: Partial<TopListStyle>) => patch({ style: { ...settings.style, ...value } });
  const fonts = topListFonts.map(font => ({ value: font, label: font }));
  return <>
    <SettingsCard title="Font">
      <div className="grid gap-2"><Label htmlFor="top-font">Font family</Label>
        <Select items={fonts} value={style.font} onValueChange={value => set({ font: value as TopListFont })}>
          <SelectTrigger id="top-font" className="w-full"><SelectValue /></SelectTrigger>
          <SelectPopup>{fonts.map(item => <SelectItem key={item.value} value={item.value}>
            <span style={{ fontFamily: displayFonts[item.value].family, fontWeight: displayFonts[item.value].weight }}>{item.label}</span>
          </SelectItem>)}</SelectPopup>
        </Select></div>
      <ToggleRow id="top-uppercase" label="All caps" checked={style.uppercase} onChange={uppercase => set({ uppercase })} />
    </SettingsCard>

    <SettingsCard title="Title">
      <SettingSlider label="Font size" value={style.titleSize} min={48} max={130} unit=" px" onChange={titleSize => set({ titleSize })} />
      <ToggleRow id="top-title-box" label="Title box (a rounded box behind each line)" checked={style.titleBox} onChange={titleBox => set({ titleBox })} />
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {style.titleBox ? <>
          <ColorRow id="top-box" label="Box" value={style.titleBoxColor} onChange={titleBoxColor => set({ titleBoxColor })} />
          <ColorRow id="top-box-text" label="Text" value={style.titleBoxTextColor} onChange={titleBoxTextColor => set({ titleBoxTextColor })} />
        </> : <ColorRow id="top-title-color" label="Font color" value={style.titleColor} onChange={titleColor => set({ titleColor })} />}
      </div>
    </SettingsCard>

    <SettingsCard title="Ranked list">
      <SettingSlider label="Font size" value={style.labelSize} min={36} max={110} unit=" px" onChange={labelSize => set({ labelSize })} />
      <Choice id="top-numbers" label="Numbers" value={style.numbers} onChange={numbers => set({ numbers })}
        options={[["plain", "1. 2. 3."], ["medals", "🥇 🥈 🥉 4."]] as const} />
      <ToggleRow id="top-crown" label="Crown 👑 on #1" checked={style.crown} onChange={crown => set({ crown })} />
      <ToggleRow id="top-podium" label="Gold, silver and bronze numbers" checked={style.podiumColors} onChange={podiumColors => set({ podiumColors })} />
      <ToggleRow id="top-upcoming" label="Show numbers still to come" checked={style.showUpcoming} onChange={showUpcoming => set({ showUpcoming })} />
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        <ColorRow id="top-label-color" label="Font color" value={style.labelColor} onChange={labelColor => set({ labelColor })} />
        <ColorRow id="top-number-color" label="Numbers" value={style.numberColor} onChange={numberColor => set({ numberColor })} />
      </div>
    </SettingsCard>

    <SettingsCard title="Text outline">
      <SettingSlider label="Thickness" value={style.outlineWidth} min={0} max={14} unit=" px" onChange={outlineWidth => set({ outlineWidth })} />
      <ColorRow id="top-outline" label="Color" value={style.outlineColor} onChange={outlineColor => set({ outlineColor })} />
    </SettingsCard>
  </>;
}

/* -------------------------------- Voiceover ------------------------------- */

function VoiceoverPanel({ settings, change }: { settings: TopListSettings; change: Change }) {
  const connected = useElevenLabs(state => state.connected);
  const narration = settings.narration;
  const speech = narration.speech ?? defaultSpeechSettings;
  const segments = topListSegments(settings);
  const ready = segments.filter(segment => narration.clips?.[segment.key]).length;
  const credits = segments.reduce((sum, segment) => sum + (narration.clips?.[segment.key] ? 0 : voiceoverCredits(segment.script, narration.voiceId)), 0);
  const [run, setRun] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    void restoreElevenLabs();
    return () => { active.current = false; };
  }, []);

  const setNarration = (value: Partial<TopListSettings["narration"]>) => change(current => ({ ...current, narration: { ...current.narration, ...value } }));
  const setTransition = (value: Partial<TopListSettings["transition"]>) => change(current => ({ ...current, transition: { ...current.transition, ...value } }));

  const voiceProblem = !segments.length ? "Turn on reading the title or the numbers to add a voiceover."
    : !narration.voiceId ? "Choose a voice to generate the voiceover."
    : connected && !isElevenVoice(narration.voiceId) ? "Choose one of your ElevenLabs voices."
    : !isElevenVoice(narration.voiceId) && !validVoice(narration.voiceId) ? "Choose a voice to generate the voiceover."
    : "";

  async function generate() {
    if (run || voiceProblem) return;
    const todo = segments.filter(segment => !narration.clips?.[segment.key]);
    setError("");
    setRun({ done: 0, total: todo.length });
    try {
      for (const [index, segment] of todo.entries()) {
        const clip = await generateNarration(segment.script, narration.voiceId, speech);
        if (!active.current) return;
        // Keep only clips for lines the video still reads.
        change(current => {
          const keys = new Set(topListSegments(current).map(item => item.key));
          const clips = Object.fromEntries(Object.entries({ ...current.narration.clips, [segment.key]: clip }).filter(([key]) => keys.has(key)));
          return { ...current, narration: { ...current.narration, clips } };
        });
        setRun({ done: index + 1, total: todo.length });
      }
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "Could not generate the voiceover.");
    } finally {
      if (active.current) setRun(null);
    }
  }

  return <>
    <SettingsCard title="Narrator">
      <ElevenLabsSettings />
      <fieldset disabled={!!run} className="min-w-0">
        <VoiceSelector value={narration.voiceId} onChange={voiceId => { setError(""); setNarration({ voiceId }); }}
          settings={narration.voiceId && <DeliverySettings voiceId={narration.voiceId} settings={speech}
            onChange={speech => setNarration({ speech })}
            effect={narration.effects} onEffectChange={effects => setNarration({ effects })} />} />
      </fieldset>
      <ToggleRow id="read-title" label="Read the title aloud" checked={narration.readTitle} onChange={readTitle => setNarration({ readTitle })} />
      <ToggleRow id="read-ranks" label="Call out each number" checked={narration.readRanks} onChange={readRanks => setNarration({ readRanks })} />
      <div className="grid gap-3 border-t pt-4">
        {run ? <div role="status" className="grid gap-2">
          <div className="flex justify-between text-sm">
            <span>Generating line {Math.min(run.done + 1, run.total)} of {run.total}…</span>
            <span className="tabular-nums text-muted-foreground">{Math.round((run.done / Math.max(1, run.total)) * 100)}%</span>
          </div>
          <Progress value={Math.round((run.done / Math.max(1, run.total)) * 100)} aria-label="Voiceover progress" />
        </div> : <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!!voiceProblem || ready === segments.length} onClick={() => void withPlan(generate, credits)}>
            <Sparkles aria-hidden="true" />{ready && ready < segments.length ? "Generate the rest" : "Generate voiceover"}
          </Button>
          {segments.length > 0 && <span role="status" className="text-sm text-muted-foreground">
            {ready === segments.length ? "Voiceover is up to date" : `${ready} of ${segments.length} lines ready`}
            {!voiceProblem && credits > 0 && ` · Uses ${formatCredits(credits)}`}
          </span>}
        </div>}
        {voiceProblem && !run && <p className="text-sm text-muted-foreground">{voiceProblem}</p>}
        <p className="text-xs leading-5 text-muted-foreground">Edit what is said for each number in Clips. Only changed lines are generated again.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </SettingsCard>

    <SettingsCard title="Bass boost transition">
      <ToggleRow id="bass-boost" label="Cut to black with a bass drop between clips" checked={settings.transition.bassBoost}
        onChange={bassBoost => setTransition({ bassBoost })} />
      {settings.transition.bassBoost && <>
        <SettingSlider label="Length" value={settings.transition.seconds} min={0.3} max={1.5} step={0.1} unit=" s"
          onChange={seconds => setTransition({ seconds })} />
        <SettingSlider label="Bass volume" value={settings.transition.volume} min={0} max={100} unit="%"
          onChange={volume => setTransition({ volume })} />
      </>}
    </SettingsCard>

    <SettingsCard title="Clip sound">
      <SettingSlider label="Clip volume" value={settings.clipVolume} min={0} max={100} unit="%"
        onChange={clipVolume => change(current => ({ ...current, clipVolume }))} />
      <p className="-mt-3 text-xs leading-5 text-muted-foreground">Clips get quieter while the narrator speaks.</p>
    </SettingsCard>

    <MusicSettings music={settings.music} onChange={value => change(current => ({ ...current, music: { ...current.music, ...value } }))} />
  </>;
}
