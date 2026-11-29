import { SpeechifyControls } from "./delivery-settings";
import { isElevenVoice } from "@/lib/elevenlabs";
import { defaultSpeechSettings, newProjectSpeechSettings, sameSpeechSettings, type SpeechSettings } from "@/lib/speech-config";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ElevenLabsSettings } from "./elevenlabs-settings";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import type { VideoProject } from "@/types/fake_text";

function SliderRow({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return <div className="grid min-h-8 grid-cols-[6.75rem_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm">
    <span>{label}</span>
    {children}
    <span className="text-right text-xs tabular-nums text-muted-foreground">{value}</span>
  </div>;
}

function setProjectSpeech(project: VideoProject, speech: SpeechSettings): VideoProject {
  if (sameSpeechSettings(project.audio.speech, speech)) return project;
  const inherited = project.participants.filter(p => !p.speech && !isElevenVoice(p.voiceId));
  return { ...project, audio: { ...project.audio, speech }, messages: project.messages.map(message =>
    message.audio && inherited.some(p => p.role === message.senderId)
      ? { ...message, audio: undefined, audioOutdated: true } : message) };
}

export function AudioPanel({ project, update }: {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
}) {
  const voiceover = project.audio.voiceover !== false;
  const boomVolume = project.audio.boomVolume ?? 100;
  const outdated = project.messages.filter(message => message.audioOutdated).length;
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [previewError, setPreviewError] = useState("");

  useEffect(() => {
    if (player.current) player.current.volume = boomVolume / 100;
  }, [boomVolume]);

  function reset() {
    update(current => {
      const next = setProjectSpeech(current, newProjectSpeechSettings);
      return { ...next, audio: { ...next.audio, voiceover: true, boomVolume: 100 } };
    });
  }

  async function previewBoom() {
    const audio = player.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setPreviewError("");
    audio.currentTime = 0;
    try {
      await audio.play();
    } catch {
      setPreviewError("Could not play the Vine Boom preview.");
    }
  }

  return (
    <div className="grid gap-3 divide-y divide-border">
      <section aria-label="Voiceover settings" className="grid gap-1.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <h2 className="text-sm font-semibold">Voiceover</h2>
          <Button size="sm" variant="ghost" onClick={reset}><RotateCcw aria-hidden="true" /> Reset to defaults</Button>
        </div>
        <div className="flex items-center justify-between gap-2 text-sm">
          <span id="voiceover-label">Enable voiceover</span>
          <Switch aria-labelledby="voiceover-label" checked={voiceover}
            onCheckedChange={checked => update(current => ({ ...current, audio: { ...current.audio, voiceover: checked } }))} />
        </div>
        {(project.participants.every(p => !p.voiceId) || project.participants.some(p => p.voiceId && !isElevenVoice(p.voiceId))) &&
          <div className="grid gap-3 py-2">
            <p className="text-xs font-medium text-muted-foreground">Speechify project defaults</p>
            <SpeechifyControls settings={project.audio.speech ?? defaultSpeechSettings}
              onChange={speech => update(current => setProjectSpeech(current, speech))} />
          </div>}
        {outdated > 0 && <p role="status" className="text-xs text-muted-foreground">
          {outdated} {outdated === 1 ? "clip needs" : "clips need"} new audio. Select Generate Audio in Conversation.
        </p>}
      </section>
      <section aria-label="Sound effects" className="grid gap-1.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Sound effects</h2>
          <Button size="sm" variant="outline" aria-label={playing ? "Stop Vine Boom preview" : "Preview Vine Boom"} onClick={() => void previewBoom()}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />} {playing ? "Stop" : "Preview"}
          </Button>
        </div>
        <audio ref={player} src="/audio/vine_boom.mp3" preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
        <SliderRow label="Vine Boom" value={`${boomVolume}%`}>
          <Slider value={[boomVolume]} step={1} getAriaLabel={() => "Vine Boom volume"} getAriaValueText={(_, value) => `${value}%`}
            onValueChange={selection => {
              const boomVolume = typeof selection === "number" ? selection : selection[0];
              update(current => ({ ...current, audio: { ...current.audio, boomVolume } }));
            }} />
        </SliderRow>
        {previewError && <p role="alert" className="text-xs text-destructive">{previewError}</p>}
      </section>
      <section aria-label="Integrations" className="grid gap-2">
        <h2 className="text-sm font-semibold">Integrations</h2>
        <ElevenLabsSettings />
      </section>
    </div>
  );
}
