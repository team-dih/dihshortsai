import { useEffect, useRef, useState } from "react";
import { withPlan } from "@/components/pricing-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { roundNarration, roundScript, type ChoiceSettings } from "@/lib/choice-reel";
import { restoreElevenLabs, useElevenLabs } from "@/lib/elevenlabs";
import { runMediaTransaction } from "@/lib/media-store";
import { generateMessageAudio } from "@/lib/message-audio";
import type { VideoProject } from "@/types/fake_text";
import { SettingSlider, SettingsCard } from "./choice-settings";
import { ElevenLabsSettings } from "./elevenlabs-settings";
import { VoiceSelector } from "./voice-selector";

export function ChoiceAudio({ project, update, onChange }: {
  project: VideoProject;
  update: (change: (current: VideoProject) => VideoProject) => void;
  onChange: (patch: Partial<ChoiceSettings>) => void;
}) {
  const settings = project.choiceSettings ?? {};
  const rounds = project.rounds ?? [];
  const connected = useElevenLabs(state => state.connected);
  const enabled = settings.narrationEnabled !== false;
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [musicError, setMusicError] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    void restoreElevenLabs();
    return () => { active.current = false; };
  }, []);

  async function upload(file: File) {
    setMusicError("");
    setUploading(true);
    try {
      const context = new OfflineAudioContext(1, 1, 8000);
      const decoded = await context.decodeAudioData(await file.arrayBuffer());
      if (!decoded.duration) throw new Error();
      const id = crypto.randomUUID();
      await runMediaTransaction("music", "readwrite", store => store.put(file, id));
      if (active.current) onChange({ music: "upload", upload: { id, name: file.name } });
    } catch {
      setMusicError("Could not open or save this audio file. Try an MP3 or WAV file.");
    } finally { setUploading(false); }
  }

  async function generate() {
    const voiceId = settings.voiceId;
    if (!voiceId || generating) return;
    setVoiceError("");
    setGenerating(true);
    try {
      for (const round of rounds) {
        if (!active.current) break;
        const script = roundScript(round);
        if (!script) continue;
        const { assetId, durationSeconds } = await generateMessageAudio(script, voiceId);
        update(current => {
          if (current.choiceSettings?.voiceId !== voiceId) return current;
          return { ...current, rounds: current.rounds?.map(item => item.id === round.id && roundScript(item) === script
            ? { ...item, narration: { script, voiceId, assetId, durationSeconds } } : item) };
        });
      }
    } catch (cause) {
      setVoiceError(cause instanceof Error ? cause.message : "Could not generate narration.");
    } finally { setGenerating(false); }
  }

  const ready = rounds.filter(round => roundNarration(round, settings)).length;
  const musicOptions = [
    { value: "default", label: "Template music" },
    ...(settings.upload ? [{ value: "upload", label: settings.upload.name }] : []),
    { value: "off", label: "No music" },
  ];
  return <>
    <SettingsCard title="Background music">
      <div className="grid gap-2"><Label htmlFor="choice-music">Track</Label>
        <Select items={musicOptions} value={settings.music ?? "default"} disabled={uploading} onValueChange={value => onChange({ music: value as ChoiceSettings["music"] })}>
          <SelectTrigger id="choice-music" className="w-full"><SelectValue /></SelectTrigger>
          <SelectPopup>{musicOptions.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
        </Select></div>
      <div className="grid gap-2"><Label htmlFor="choice-music-upload">Upload music</Label>
        <Input id="choice-music-upload" type="file" accept="audio/*" disabled={uploading} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }} />
        {uploading && <p className="text-sm text-muted-foreground" role="status">Saving track…</p>}
        {musicError && <p className="text-sm text-destructive" role="alert">{musicError}</p>}
      </div>
      {settings.music !== "off" && <SettingSlider label="Music volume" value={settings.musicVolume ?? 20} min={0} max={100} unit="%" onChange={musicVolume => onChange({ musicVolume })} />}
    </SettingsCard>
    <SettingsCard title="Round narrator">
      <ElevenLabsSettings />
      {(connected || settings.voiceId) && <>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="choice-narration">Narrate the choices</Label>
          <Switch id="choice-narration" checked={enabled} disabled={generating} onCheckedChange={narrationEnabled => onChange({ narrationEnabled })} />
        </div>
        {enabled && <>
          {connected && <fieldset disabled={generating} className="min-w-0"><VoiceSelector value={settings.voiceId ?? ""}
            onChange={voiceId => { setVoiceError(""); onChange({ voiceId }); }} /></fieldset>}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" disabled={generating || !connected || !settings.voiceId || !rounds.some(round => roundScript(round))}
              onClick={() => void withPlan(generate)}>{generating ? "Generating narration…" : "Generate narration"}</Button>
            {settings.voiceId && <span role="status" className="text-sm text-muted-foreground">{ready} of {rounds.length} rounds ready</span>}
          </div>
          {rounds.some(round => !roundScript(round)) && <p className="text-sm text-muted-foreground">Fill in both choices to narrate a round.</p>}
        </>}
      </>}
      {voiceError && <p className="text-sm text-destructive" role="alert">{voiceError}</p>}
    </SettingsCard>
    <SettingsCard title="Round sounds">
      <SettingSlider label="Tick and reveal volume" value={settings.effectsVolume ?? 65} min={0} max={100} unit="%" onChange={effectsVolume => onChange({ effectsVolume })} />
    </SettingsCard>
  </>;
}
