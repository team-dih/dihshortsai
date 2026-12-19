"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { newCaptionsSettings, type CaptionsSettings } from "@/lib/captions";
import { newSplitSettings, splitBoxes, splitPresets, type SplitSettings } from "@/lib/split-screen";
import type { BackgroundClip, VideoProject } from "@/types/fake_text";
import { BackgroundPanel } from "./background-panel";
import { CaptionStylePanel, TranscriptPanel, VideoPanel } from "./captions-editor";
import { SettingSlider, SettingsCard } from "./choice-settings";
import { ColorInput } from "./color-picker";
import { EditorLayout } from "./editor-layout";
import { splitSections } from "./editor-sections";
import { useSplitReel } from "./use-split-reel";

const descriptions: Record<string, string> = {
  video: "Upload the clip people came for: a podcast, a movie scene or a stream highlight. It keeps its sound.",
  gameplay: "Satisfying gameplay keeps people watching while they listen. Minecraft parkour works best.",
  layout: "How the frame is shared between your clip and the gameplay.",
  transcript: "Generate word-by-word captions from your clip's speech, then fix any words it got wrong.",
  style: "Captions sit on the line between the halves. Pick a look, then fine-tune it.",
};

type EditorProps = {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
  backgrounds?: BackgroundClip[];
  backgroundListFailed?: boolean;
};

export function SplitEditor({ project, update, backgrounds, backgroundListFailed }: EditorProps) {
  const captions = project.captions ?? newCaptionsSettings();
  const split = project.split ?? newSplitSettings();
  const background = "crop" in project.background ? project.background : null;
  const reel = useSplitReel(project.name, captions, split, background);
  const [active, setActive] = useState(captions.video ? "layout" : "video");
  const backgroundUpload = useRef<HTMLInputElement>(null);
  const heading = splitSections.flatMap<{ id: string; label: string }>(section => [...section.items]).find(item => item.id === active)?.label ?? "Clip";
  const changeCaptions = (patch: Partial<CaptionsSettings>) =>
    update(current => ({ ...current, captions: { ...(current.captions ?? newCaptionsSettings()), ...patch } }));
  const changeSplit = (patch: Partial<SplitSettings>) =>
    update(current => ({ ...current, split: { ...(current.split ?? newSplitSettings()), ...patch } }));
  const seam = Math.round((splitBoxes(split).seam / 1920) * 100);

  return <EditorLayout name={project.name} onRename={name => update(current => ({ ...current, name }))}
    sections={splitSections} activeItem={active} onSelect={setActive} heading={heading} description={descriptions[active]}
    sectionAction={active === "gameplay"
      ? <Button size="sm" variant="outline" onClick={() => backgroundUpload.current?.click()}><Upload aria-hidden="true" /> Upload</Button>
      : active === "style" && captions.style
      ? <Button variant="outline" size="sm" onClick={() => changeCaptions({ style: undefined })}>Reset to preset</Button>
      : null}
    {...reel}>
    {active === "video" && <VideoPanel settings={captions} onChange={changeCaptions} onUploaded={() => setActive("gameplay")} />}
    {active === "gameplay" && <>
      <BackgroundPanel background={project.background} clips={backgrounds} libraryUnavailable={backgroundListFailed}
        uploadInput={backgroundUpload} onChange={background => update(current => ({ ...current, background }))} />
      <SettingsCard title="Gameplay sound">
        <SettingSlider label="Volume" value={split.gameplayVolume} min={0} max={100} unit="%" onChange={gameplayVolume => changeSplit({ gameplayVolume })} />
        <p className="-mt-3 text-xs leading-5 text-muted-foreground">Most split screens keep the gameplay silent so the clip is easy to hear.</p>
      </SettingsCard>
    </>}
    {active === "layout" && <LayoutPanel split={split} fit={captions.fit} onChange={changeSplit} />}
    {active === "transcript" && <TranscriptPanel settings={captions} onChange={changeCaptions} onUpload={() => setActive("video")} />}
    {active === "style" && <CaptionStylePanel settings={captions} base={{ position: seam }} onChange={changeCaptions} />}
  </EditorLayout>;
}

function LayoutPanel({ split, fit, onChange }: { split: SplitSettings; fit: CaptionsSettings["fit"]; onChange: (patch: Partial<SplitSettings>) => void }) {
  const setFocus = (patch: Partial<SplitSettings["focus"]>) => onChange({ focus: { ...split.focus, ...patch } });
  return <>
    <SettingsCard title="Split">
      <div className="grid gap-2">
        <span id="split-ratio" className="text-sm font-medium">Clip / gameplay</span>
        <SegmentedControl role="radiogroup" aria-labelledby="split-ratio">
          {splitPresets.map(preset => <SegmentedControlItem key={preset.clipShare} role="radio" aria-checked={split.clipShare === preset.clipShare}
            data-checked={split.clipShare === preset.clipShare ? "" : undefined} onClick={() => onChange({ clipShare: preset.clipShare })}>{preset.label}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
      <SettingSlider label="Clip height" value={split.clipShare} min={30} max={70} unit="%" onChange={clipShare => onChange({ clipShare })} />
      <div className="grid gap-2">
        <span id="split-position" className="text-sm font-medium">Clip position</span>
        <SegmentedControl role="radiogroup" aria-labelledby="split-position">
          {([[true, "Clip on top"], [false, "Gameplay on top"]] as const).map(([clipOnTop, label]) =>
            <SegmentedControlItem key={label} role="radio" aria-checked={split.clipOnTop === clipOnTop}
              data-checked={split.clipOnTop === clipOnTop ? "" : undefined} onClick={() => onChange({ clipOnTop })}>{label}</SegmentedControlItem>)}
        </SegmentedControl>
      </div>
    </SettingsCard>

    <SettingsCard title="Clip framing">
      {fit === "cover" ? <>
        <SettingSlider label="Zoom" value={split.focus.zoom} min={1} max={3} step={0.05} unit="×" onChange={zoom => setFocus({ zoom })} />
        <SettingSlider label="Horizontal focus" value={split.focus.x} min={0} max={100} unit="%" onChange={x => setFocus({ x })} />
        <SettingSlider label="Vertical focus" value={split.focus.y} min={0} max={100} unit="%" onChange={y => setFocus({ y })} />
        <p className="-mt-2 text-xs leading-5 text-muted-foreground">Move the focus onto the speaker&apos;s face. A wide clip shows only its middle by default.</p>
      </> : <p className="text-sm text-muted-foreground">The whole clip is shown with bars around it. Choose “Fill the frame” in Clip to zoom and reframe it.</p>}
    </SettingsCard>

    <SettingsCard title="Divider">
      <SettingSlider label="Line thickness" value={split.divider.width} min={0} max={24} unit=" px"
        onChange={width => onChange({ divider: { ...split.divider, width } })} />
      {split.divider.width > 0 && <div className="flex items-center justify-between gap-2">
        <Label htmlFor="split-divider-color">Line color</Label>
        <ColorInput id="split-divider-color" value={split.divider.color} onChange={event => onChange({ divider: { ...split.divider, color: event.target.value } })} />
      </div>}
    </SettingsCard>
  </>;
}
