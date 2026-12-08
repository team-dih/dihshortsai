import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";

const weightOptions = [{ value: 400, label: "Regular" }, { value: 700, label: "Bold" }, { value: 900, label: "Heavy" }];
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { buildChoiceTimeline, choiceFonts, defaultChoiceAppearance, type ChoiceSettings } from "@/lib/choice-reel";
import { reelFps } from "@/lib/reel-timeline";
import type { ChoiceRound } from "@/types/fake_text";

export function SettingsCard({ title, children }: { title: string; children: ReactNode }) {
  return <Card className="bg-background/40"><CardHeader><CardTitle>{title}</CardTitle></CardHeader>
    <CardContent className="grid gap-5">{children}</CardContent></Card>;
}

export function SettingSlider({ label, value, min, max, step = 1, unit, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (value: number) => void;
}) {
  return <div className="grid gap-1">
    <div className="flex items-baseline justify-between gap-3 text-sm font-medium">
      <span>{label}</span><span className="tabular-nums text-muted-foreground">{value}{unit}</span>
    </div>
    <Slider value={[value]} min={min} max={max} step={step} className="[&>div]:min-h-7"
      getAriaLabel={() => label} getAriaValueText={(_, number) => number + unit}
      onValueChange={selection => onChange(typeof selection === "number" ? selection : selection[0])} />
  </div>;
}

const colors = [
  ["topColor", "Option A"], ["bottomColor", "Option B"], ["textColor", "Choice text"],
  ["borderColor", "Borders and divider"], ["winningColor", "Winning result"], ["losingColor", "Losing result"],
] as const;

export function ChoiceAppearance({ appearance, onChange }: {
  appearance: typeof defaultChoiceAppearance; onChange: (patch: ChoiceSettings["appearance"]) => void;
}) {
  return <>
    <SettingsCard title="Colors">
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">{colors.map(([key, label]) =>
        <div key={key} className="flex items-center justify-between gap-2">
          <Label htmlFor={key}>{label}</Label>
          <Input id={key} type="color" className="h-9 w-12 cursor-pointer p-1" value={appearance[key]}
            onChange={event => onChange({ [key]: event.target.value })} />
        </div>)}</div>
    </SettingsCard>
    <SettingsCard title="Typography">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2"><Label htmlFor="choice-font">Font</Label>
          <Select items={Object.keys(choiceFonts).map(font => ({ value: font, label: font }))} value={appearance.font} onValueChange={value => onChange({ font: value as keyof typeof choiceFonts })}>
          <SelectTrigger id="choice-font" className="w-full"><SelectValue /></SelectTrigger>
          <SelectPopup>{Object.keys(choiceFonts).map(font => ({ value: font, label: font })).map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
        </Select></div>
        <div className="grid gap-2"><Label htmlFor="choice-weight">Font weight</Label>
          <Select items={weightOptions} value={appearance.weight} onValueChange={value => onChange({ weight: Number(value) })}>
          <SelectTrigger id="choice-weight" className="w-full"><SelectValue /></SelectTrigger>
          <SelectPopup>{weightOptions.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
        </Select></div>
      </div>
      <SettingSlider label="Font size" value={appearance.size} min={44} max={100} unit=" px" onChange={size => onChange({ size })} />
      <SettingSlider label="Font border width" value={appearance.textBorderWidth} min={0} max={24} unit=" px" onChange={textBorderWidth => onChange({ textBorderWidth })} />
    </SettingsCard>
    <SettingsCard title="Images">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="choice-image-background">Image card background</Label>
        <Switch id="choice-image-background" checked={appearance.imageBackground}
          onCheckedChange={imageBackground => onChange({ imageBackground })} />
      </div>
      {appearance.imageBackground ? <>
        <SettingSlider label="Card width" value={appearance.cardWidthPercent} min={20} max={100} unit="%"
          onChange={cardWidthPercent => onChange({ cardWidthPercent })} />
        <SettingSlider label="Card height" value={appearance.cardHeightPercent} min={20} max={100} unit="%"
          onChange={cardHeightPercent => onChange({ cardHeightPercent })} />
        <SettingSlider label="Image border width" value={appearance.borderWidth} min={0} max={24} unit=" px"
          onChange={borderWidth => onChange({ borderWidth })} />
      </> : <SettingSlider label="Image width" value={appearance.imageWidthPercent} min={20} max={100} unit="%"
        onChange={imageWidthPercent => onChange({ imageWidthPercent })} />}
    </SettingsCard>
  </>;
}

export function ChoiceTiming({ rounds, settings, onChange }: {
  rounds: ChoiceRound[]; settings: ChoiceSettings; onChange: (patch: Partial<ChoiceSettings>) => void;
}) {
  const duration = buildChoiceTimeline(rounds, settings).durationInFrames / reelFps;
  return <SettingsCard title="Round timing">
    <SettingSlider label="Thinking time" min={1} max={15} step={0.5} value={settings.thinkingSeconds ?? 3} unit=" s"
      onChange={thinkingSeconds => onChange({ thinkingSeconds })} />
    <SettingSlider label="Result duration" min={0.5} max={10} step={0.5} value={settings.resultSeconds ?? 2} unit=" s"
      onChange={resultSeconds => onChange({ resultSeconds })} />
    <div className="flex justify-between gap-3 border-t pt-4 text-sm">
      <span>Total video duration</span><span className="font-medium tabular-nums">{Number(duration.toFixed(1))} s</span>
    </div>
  </SettingsCard>;
}
