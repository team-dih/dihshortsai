"use client";

import { choiceSections } from "./editor-sections";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { GeneratedScripts } from "@/lib/ai-script";
import { runMediaTransaction } from "@/lib/media-store";
import { newRound } from "@/lib/templates";
import { defaultChoiceAppearance, type ChoiceSettings } from "@/lib/choice-reel";
import type { Choice, ChoiceRound, VideoProject } from "@/types/fake_text";
import { EditorLayout } from "./editor-layout";
import { GenerateScriptDialog } from "./generate-script-dialog";
import { useReel } from "./use-reel";
import { ChoiceAudio } from "./choice-audio";
import { ChoiceAppearance, ChoiceTiming } from "./choice-settings";

type EditorProps = {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
};

export function ChoiceEditor({ project, update }: EditorProps) {
  const reel = useReel(project, null);
  const [active, setActive] = useState("rounds");
  const settings = project.choiceSettings ?? {};
  const heading = choiceSections.flatMap(section => section.items).find(item => item.id === active)?.label;
  function changeSettings(patch: Partial<ChoiceSettings>) {
    update(current => ({ ...current, choiceSettings: { ...current.choiceSettings, ...patch } }));
  }
  function applyScript({ rounds }: GeneratedScripts["would-you-rather"]) {
    let previous: ChoiceRound[] | undefined;
    update(current => {
      previous = current.rounds;
      return { ...current, rounds: rounds.map(round => ({ ...round, id: crypto.randomUUID() })) };
    });
    return () => update(current => ({ ...current, rounds: previous }));
  }
  return <EditorLayout name={project.name} onRename={name => update(current => ({ ...current, name }))}
    sections={choiceSections} activeItem={active} onSelect={setActive} heading={heading ?? "Rounds"}
    description={active === "timing" ? "Thinking time starts after the narrator finishes reading both choices." : undefined}
    sectionAction={active === "rounds"
      ? <GenerateScriptDialog template="would-you-rather" hasContent={!!project.rounds?.length} onGenerated={applyScript} />
      : active === "appearance" && <Button variant="outline" size="sm"
        onClick={() => changeSettings({ appearance: undefined })}>Reset to defaults</Button>}
    {...reel}>
    {active === "rounds" && <RoundsPanel project={project} update={update} />}
    {active === "appearance" && <ChoiceAppearance appearance={{ ...defaultChoiceAppearance, ...settings.appearance }}
      onChange={patch => update(current => ({ ...current, choiceSettings: {
        ...current.choiceSettings, appearance: { ...current.choiceSettings?.appearance, ...patch },
      } }))} />}
    {active === "timing" && <ChoiceTiming rounds={project.rounds ?? []} settings={settings} onChange={changeSettings} />}
    {active === "audio" && <ChoiceAudio project={project} update={update} onChange={changeSettings} />}
  </EditorLayout>;
}

function RoundsPanel({ project, update }: EditorProps) {
  const [error, setError] = useState("");
  const rounds = project.rounds ?? [];
  function changeRounds(change: (rounds: ChoiceRound[]) => ChoiceRound[]) {
    update(current => ({ ...current, rounds: change(current.rounds ?? []) }));
  }
  function editChoice(id: string, index: number, patch: Partial<Choice>) {
    changeRounds(list => list.map(round => {
      if (round.id !== id) return round;
      const choices: [Choice, Choice] = [...round.choices];
      choices[index] = { ...choices[index], ...patch };
      return { ...round, choices };
    }));
  }
  async function attach(file: File, id: string, index: number) {
    setError("");
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const imageId = crypto.randomUUID();
      await runMediaTransaction("images", "readwrite", store => store.put(file, imageId));
      editChoice(id, index, { imageId });
    } catch {
      setError("The image could not be opened or saved. Try a smaller JPG or PNG.");
    } finally { URL.revokeObjectURL(url); }
  }
  const appearance = { ...defaultChoiceAppearance, ...project.choiceSettings?.appearance };
  return <>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {rounds.map((round, n) => <Card key={round.id} className="bg-card">
      <CardHeader className="flex items-center justify-between"><CardTitle>Round {n + 1}</CardTitle>
        <Button variant="ghost" size="icon-sm" aria-label={`Remove round ${n + 1}`} disabled={rounds.length === 1}
          onClick={() => changeRounds(list => list.filter(item => item.id !== round.id))}><Trash2 /></Button>
      </CardHeader>
      <CardContent className="grid gap-5">
        {round.choices.map((choice, index) => <div key={index} className="grid gap-2">
          <Label htmlFor={round.id + index}><span className="size-2 rounded-full" style={{ backgroundColor: index ? appearance.bottomColor : appearance.topColor }} />
            {index ? "Option B" : "Option A"}</Label>
          <Input id={round.id + index} maxLength={60} value={choice.text} onChange={e => editChoice(round.id, index, { text: e.target.value })} />
          <Input type="file" accept="image/*" aria-label={`Round ${n + 1} choice ${index + 1} image`} onChange={e => {
            const file = e.target.files?.[0];
            if (file) void attach(file, round.id, index);
            e.target.value = "";
          }} />
          {choice.imageId && <Button className="justify-self-start" size="sm" variant="ghost" onClick={() => editChoice(round.id, index, { imageId: undefined })}>Remove image</Button>}
        </div>)}
        <div className="grid gap-2"><Label htmlFor={round.id + "-percent"}>Option A result (%)</Label>
          <div className="flex items-center gap-3"><Input className="w-24" id={round.id + "-percent"} type="number" min={0} max={100} value={round.percent}
            onChange={e => { const percent = Math.min(100, Math.max(0, Math.round(Number(e.target.value))));
              changeRounds(list => list.map(item => item.id === round.id ? { ...item, percent } : item)); }} />
            <span className="text-sm text-muted-foreground">Option B {100 - round.percent}%</span></div>
        </div>
      </CardContent>
    </Card>)}
    <Button variant="outline" className="justify-self-start" onClick={() => changeRounds(list => [...list, newRound()])}><Plus />Add round</Button>
  </>;
}
