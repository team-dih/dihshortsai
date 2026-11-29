import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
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
  const eleven = isElevenVoice(voiceId);
  const values = settings.eleven ?? elevenDefaults;
  return <Popover>
    <PopoverTrigger render={<Button variant="ghost" size="xs" className="ml-auto" aria-label="Voice settings" />}>
      <SlidersHorizontal aria-hidden="true" /> Settings
    </PopoverTrigger>
    <PopoverContent align="start" className="max-h-(--available-height) max-w-[calc(100vw-2rem)] gap-4 overflow-y-auto p-4">
      <PopoverHeader>
        <PopoverTitle>Voice settings</PopoverTitle>
        <PopoverDescription className="text-xs">Regenerate existing clips to hear changes.</PopoverDescription>
      </PopoverHeader>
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
    </PopoverContent>
  </Popover>;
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
