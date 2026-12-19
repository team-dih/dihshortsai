"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { formatCredits } from "@/lib/pricing";
import { withPlan } from "@/components/pricing-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isElevenVoice, restoreElevenLabs, useElevenLabs } from "@/lib/elevenlabs";
import { runMediaTransaction } from "@/lib/media-store";
import { voiceoverCredits } from "@/lib/message-audio";
import { generateNarration } from "@/lib/narration";
import { hasPostCard, narrationSegments, type RedditSettings } from "@/lib/reddit-story";
import { defaultSpeechSettings, validVoice } from "@/lib/speech-config";
import { ToggleRow } from "./captions-editor";
import { SettingSlider, SettingsCard } from "./choice-settings";
import { DeliverySettings } from "./delivery-settings";
import { ElevenLabsSettings } from "./elevenlabs-settings";
import { VoiceSelector } from "./voice-selector";

type Props = {
  settings: RedditSettings;
  change: (update: (settings: RedditSettings) => RedditSettings) => void;
};

/** Saves a new clip and drops clips of pieces the narrator no longer reads. */
function withClip(settings: RedditSettings, key: string, clip: NonNullable<RedditSettings["narration"]["clips"]>[string]) {
  const current = new Set(narrationSegments(settings).map(segment => segment.key));
  if (!current.has(key)) return settings;
  const clips = Object.fromEntries(Object.entries({ ...settings.narration.clips, [key]: clip }).filter(([id]) => current.has(id)));
  return { ...settings, narration: { ...settings.narration, clips } };
}

export function RedditNarration({ settings, change }: Props) {
  const connected = useElevenLabs(state => state.connected);
  const narration = settings.narration;
  const speech = narration.speech ?? defaultSpeechSettings;
  const segments = narrationSegments(settings);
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

  const voiceProblem = !narration.voiceId ? "Choose a voice to generate the narration."
    : connected && !isElevenVoice(narration.voiceId) ? "Choose one of your ElevenLabs voices."
    : !isElevenVoice(narration.voiceId) && !validVoice(narration.voiceId) ? "Choose a voice to generate the narration."
    : !segments.length ? (hasPostCard(settings) ? "Write a post title or a story first." : "Write the story first.")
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
        change(current => withClip(current, segment.key, clip));
        setRun({ done: index + 1, total: todo.length });
      }
    } catch (cause) {
      if (active.current) setError(cause instanceof Error ? cause.message : "Could not generate the narration.");
    } finally {
      if (active.current) setRun(null);
    }
  }

  function setNarration(patch: Partial<RedditSettings["narration"]>) {
    change(current => ({ ...current, narration: { ...current.narration, ...patch } }));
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
      {hasPostCard(settings) && <>
      <ToggleRow id="narrate-title" label="Read the post title aloud" checked={narration.narrateTitle}
        onChange={narrateTitle => setNarration({ narrateTitle })} />
      {narration.narrateTitle && <SettingSlider label="Pause after the title" value={narration.pauseMs / 1000} min={0} max={2} step={0.1} unit=" s"
        onChange={seconds => setNarration({ pauseMs: Math.round(seconds * 1000) })} />}
      </>}
      <div className="grid gap-3 border-t pt-4">
        {run ? <div role="status" className="grid gap-2">
          <div className="flex justify-between text-sm">
            <span>Generating part {Math.min(run.done + 1, run.total)} of {run.total}…</span>
            <span className="tabular-nums text-muted-foreground">{Math.round((run.done / Math.max(1, run.total)) * 100)}%</span>
          </div>
          <Progress value={Math.round((run.done / Math.max(1, run.total)) * 100)} aria-label="Narration progress" />
        </div> : <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!!voiceProblem || ready === segments.length} onClick={() => void withPlan(generate, credits)}>
            <Sparkles aria-hidden="true" />{ready && ready < segments.length ? "Generate the rest" : "Generate narration"}
          </Button>
          {segments.length > 0 && <span role="status" className="text-sm text-muted-foreground">
            {ready === segments.length ? "Narration is up to date" : `${ready} of ${segments.length} ${segments.length === 1 ? "part" : "parts"} ready`}
            {!voiceProblem && credits > 0 && ` · Uses ${formatCredits(credits)}`}
          </span>}
        </div>}
        {voiceProblem && !run && <p className="text-sm text-muted-foreground">{voiceProblem}</p>}
        {narration.voiceId && !isElevenVoice(narration.voiceId) && !voiceProblem && <p className="text-xs leading-5 text-muted-foreground">
          This voice doesn’t report word timing, so captions are timed by estimate. ElevenLabs voices sync captions to every word.
        </p>}
        <p className="text-xs leading-5 text-muted-foreground">Edits to the title or story only regenerate the parts that changed.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </SettingsCard>
    <MusicSettings music={settings.music} onChange={patch => change(current => ({ ...current, music: { ...current.music, ...patch } }))} />
  </>;
}

/** Background music: off, the built-in track or an uploaded file. */
export function MusicSettings({ music, onChange: setMusic }: { music: RedditSettings["music"]; onChange: (patch: Partial<RedditSettings["music"]>) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    setUploading(true);
    try {
      const decoded = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await file.arrayBuffer());
      if (!decoded.duration) throw new Error();
      const id = crypto.randomUUID();
      await runMediaTransaction("music", "readwrite", store => store.put(file, id));
      setMusic({ track: "upload", upload: { id, name: file.name } });
    } catch {
      setError("Could not open or save this audio file. Try an MP3 or WAV file.");
    } finally { setUploading(false); }
  }

  const tracks = [
    { value: "off", label: "No music" },
    { value: "built-in", label: "Built-in track" },
    ...(music.upload ? [{ value: "upload", label: music.upload.name }] : []),
  ];
  return <SettingsCard title="Background music">
    <div className="grid gap-2"><Label htmlFor="reddit-music">Track</Label>
      <Select items={tracks} value={music.track} disabled={uploading} onValueChange={value => setMusic({ track: value as RedditSettings["music"]["track"] })}>
        <SelectTrigger id="reddit-music" className="w-full"><SelectValue /></SelectTrigger>
        <SelectPopup>{tracks.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
      </Select></div>
    <div className="grid gap-2"><Label htmlFor="reddit-music-upload">Upload music</Label>
      <Input id="reddit-music-upload" type="file" accept="audio/*" disabled={uploading} onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void upload(file);
      }} />
      {uploading && <p role="status" className="text-sm text-muted-foreground">Saving track…</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
    {music.track !== "off" && <SettingSlider label="Music volume" value={music.volume} min={0} max={100} unit="%"
      onChange={volume => setMusic({ volume })} />}
  </SettingsCard>;
}
