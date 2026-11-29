import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { isElevenVoice } from "@/lib/elevenlabs";
import { elevenDefaults, newProjectSpeechSettings, speechPresets, type SpeechSettings } from "@/lib/speech-config";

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

export function DeliverySettings({ voiceId, settings, onChange }: {
  voiceId: string; settings: SpeechSettings; onChange: (settings: SpeechSettings) => void;
}) {
  const [open, setOpen] = useState(false);
  const eleven = isElevenVoice(voiceId);
  const values = settings.eleven ?? elevenDefaults;
  return <section className="grid gap-3 border-t pt-3">
    <Button variant="ghost" size="sm" aria-expanded={open} className="justify-between" onClick={() => setOpen(!open)}>
      Voice settings <ChevronDown className={open ? "rotate-180" : ""} />
    </Button>
    {open && <div className="grid gap-5 px-2 pb-2">
      <p className="text-xs text-muted-foreground">Applies to this participant’s generated audio. Regenerate existing clips to hear changes.</p>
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
      <Button variant="outline" size="sm" className="justify-self-start"
        onClick={() => onChange(eleven ? { ...settings, eleven: undefined } : { ...settings, ...newProjectSpeechSettings })}>
        Reset voice settings
      </Button>
    </div>}
  </section>;
}

export function SpeechifyControls({ settings, onChange }: { settings: SpeechSettings; onChange: (settings: SpeechSettings) => void }) {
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
