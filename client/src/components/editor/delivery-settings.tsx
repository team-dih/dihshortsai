import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { isElevenVoice } from "@/lib/elevenlabs";
import { SettingsPopover, SettingsPopoverSection, SettingsPopoverTrigger } from "./settings-popover";
import { elevenDefaults, newProjectSpeechSettings, speechPresets, type SpeechSettings } from "@/lib/speech-config";
import { effectLimits, effectPresets, neutralEffect, type VoiceEffect } from "@/lib/voice-effects";

const elevenControls = [
  { key: "speed", label: "Speaking speed", hint: "Set the pace of this speaker.", min: 0.7, max: 1.2 },
  { key: "stability", label: "Stability", hint: "Higher values give a more consistent delivery.", min: 0, max: 1 },
  { key: "similarity_boost", label: "Voice similarity", hint: "Higher values follow the original voice more closely.", min: 0, max: 1 },
  { key: "style", label: "Style exaggeration", hint: "Emphasize the voice’s characteristic delivery.", min: 0, max: 1 },
] as const;
const labels = { rate: "Speaking speed", pitch: "Pitch", volume: "Volume" };
function presetName(value: string) {
  const label = value === "medium" ? "normal" : value.replace("x-", "very ");
  return label[0].toUpperCase() + label.slice(1);
}

export function DeliverySettings({ voiceId, settings, onChange, effect, onEffectChange }: {
  voiceId: string; settings: SpeechSettings; onChange: (settings: SpeechSettings) => void;
  effect?: VoiceEffect; onEffectChange: (effect: VoiceEffect) => void;
}) {
  const eleven = isElevenVoice(voiceId);
  const values = settings.eleven ?? elevenDefaults;
  return <SettingsPopover title="Speed & pitch" description="Applies to generated clips right away, without regenerating them."
    trigger={<SettingsPopoverTrigger render={<Button variant="ghost" size="xs" className="ml-auto" aria-label="Voice settings" />}>
      <SlidersHorizontal aria-hidden="true" /> Settings
    </SettingsPopoverTrigger>}>
    <EffectControls effect={effect} onChange={onEffectChange} />
    <SettingsPopoverSection title="Voice" description="Regenerate existing clips to hear changes.">
      {eleven ? <>
        {elevenControls.map(({ key, label, hint, min, max }) => {
          const format = (n: number) => key === "speed" ? n.toFixed(2) + "×" : Math.round(n * 100) + "%";
          return <div key={key} className="grid gap-2">
            <div className="flex justify-between text-sm"><span>{label}</span><span className="tabular-nums">{format(values[key])}</span></div>
            <Slider min={min} max={max} step={0.01} value={[values[key]]} getAriaLabel={() => label}
              getAriaValueText={(_, n) => format(n)} onValueChange={n => onChange({ ...settings, eleven: { ...values, [key]: Array.isArray(n) ? n[0] : n } })} />
            <p className="text-xs text-muted-foreground">{hint}</p>
          </div>;
        })}
        <div className="flex items-center justify-between text-sm">Speaker boost
          <Switch aria-label="Speaker boost" checked={values.use_speaker_boost}
            onCheckedChange={checked => onChange({ ...settings, eleven: { ...values, use_speaker_boost: checked } })} />
        </div>
      </> : <SpeechifyControls settings={settings} onChange={onChange} />}
      <Button variant="outline" size="sm" className="self-start"
        onClick={() => onChange(eleven ? { ...settings, eleven: undefined } : { ...settings, ...newProjectSpeechSettings })}>
        Reset voice settings
      </Button>
    </SettingsPopoverSection>
  </SettingsPopover>;
}

const first = (value: number | readonly number[]) => typeof value === "number" ? value : value[0];
const speedText = (speed: number) => speed.toFixed(2) + "×";
const pitchText = (pitch: number) => pitch === 0 ? "Original" : `${pitch > 0 ? "+" : "−"}${Math.abs(pitch)} semitones`;

/** Sliders show the value while dragging and save it on release, so the clips are processed once per change. */
function EffectControls({ effect = neutralEffect, onChange }: { effect?: VoiceEffect; onChange: (effect: VoiceEffect) => void }) {
  const [draft, setDraft] = useState<VoiceEffect | null>(null);
  const current = draft ?? effect;
  const linked = current.pitch === undefined;
  const preset = effectPresets.find(({ effect: option }) => option.speed === current.speed && option.pitch === current.pitch);
  const save = (next: VoiceEffect) => {
    setDraft(null);
    onChange(next);
  };
  return <>
    <SegmentedControl size="sm" role="radiogroup" aria-label="Speed and pitch preset">
      {effectPresets.map(option => <SegmentedControlItem key={option.label} role="radio" aria-checked={preset === option}
        data-checked={preset === option ? "" : undefined} onClick={() => save(option.effect)}>{option.label}</SegmentedControlItem>)}
    </SegmentedControl>
    <div className="grid gap-2">
      <div className="flex justify-between text-sm"><span>Playback speed</span><span className="tabular-nums">{speedText(current.speed)}</span></div>
      <Slider min={effectLimits.minSpeed} max={effectLimits.maxSpeed} step={0.05} value={[current.speed]} getAriaLabel={() => "Playback speed"}
        getAriaValueText={(_, n) => speedText(n)} onValueChange={n => setDraft({ ...effect, speed: first(n) })}
        onValueCommitted={n => save({ ...effect, speed: first(n) })} />
    </div>
    <div className="flex items-center justify-between gap-4 text-sm">
      <span>Pitch follows speed<span className="block text-xs text-muted-foreground">Faster sounds higher, like a sped-up song.</span></span>
      <Switch aria-label="Pitch follows speed" checked={linked}
        onCheckedChange={checked => save(checked ? { speed: current.speed } : { speed: current.speed, pitch: Math.round(24 * Math.log2(current.speed)) / 2 })} />
    </div>
    {!linked && <div className="grid gap-2">
      <div className="flex justify-between text-sm"><span>Pitch</span><span className="tabular-nums">{pitchText(current.pitch ?? 0)}</span></div>
      <Slider min={effectLimits.minPitch} max={effectLimits.maxPitch} step={0.5} value={[current.pitch ?? 0]} getAriaLabel={() => "Pitch"}
        getAriaValueText={(_, n) => pitchText(n)} onValueChange={n => setDraft({ ...effect, pitch: first(n) })}
        onValueCommitted={n => save({ ...effect, pitch: first(n) })} />
    </div>}
  </>;
}

function SpeechifyControls({ settings, onChange }: { settings: SpeechSettings; onChange: (settings: SpeechSettings) => void }) {
  return <>{(Object.keys(labels) as (keyof typeof labels)[]).map(key => {
        const options = speechPresets[key];
        return <div key={key} className="grid gap-2">
          <div className="flex justify-between text-sm"><span>{labels[key]}</span><span className="capitalize">{presetName(settings[key])}</span></div>
          <Slider max={options.length - 1} step={1} value={[options.indexOf(settings[key])]} getAriaLabel={() => labels[key]}
            getAriaValueText={(_, n) => presetName(options[n])}
            onValueChange={n => onChange({ ...settings, [key]: options[Array.isArray(n) ? n[0] : n] })} />
        </div>;
      })}</>;
}
