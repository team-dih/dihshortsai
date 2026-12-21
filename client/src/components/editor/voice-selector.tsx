"use client";

import { AudioLines, ChevronsUpDown, Pause, Play } from "lucide-react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isElevenVoice, useElevenLabs } from "@/lib/elevenlabs";
import { voices } from "@/lib/speech-config";

export function VoiceSelector({ value, onChange, settings }: {
  value: string;
  onChange: (id: string) => void;
  settings?: ReactNode;
}) {
  const elevenVoices = useElevenLabs(state => state.voices);
  const restoring = useElevenLabs(state => state.restoring);
  const connected = useElevenLabs(state => state.connected);
  const catalog = useMemo(() => [
    ...(connected ? [] : voices).map(voice => ({
      id: voice.id, name: voice.name, gender: voice.gender, description: `Speechify · ${voice.gender}`,
      preview: `https://vms.cdn.speechify.com/previews/${voice.preview}.mp3`,
    })),
    ...elevenVoices.map(voice => ({
      id: "eleven:" + voice.voice_id, name: voice.name, gender: voice.gender,
      description: [voice.description, voice.gender, "ElevenLabs"].filter(Boolean).join(" · "),
      preview: voice.preview_url,
    })),
  ].sort((a, b) => a.name.localeCompare(b.name)), [connected, elevenVoices]);
  const selected = catalog.find(voice => voice.id === value);
  const loadingSelectedVoice = restoring && isElevenVoice(value) && !selected;
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState("Female");
  const [query, setQuery] = useState("");
  const [playing, setPlaying] = useState<string>();
  const [previewError, setPreviewError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const search = query.trim().toLowerCase();

  function stopPreview() {
    audio.current?.pause();
    setPlaying(undefined);
    setPreviewError(false);
  }

  function previewVoice(voice: (typeof catalog)[number]) {
    const player = audio.current;
    if (!player || !voice.preview) return;
    stopPreview();
    if (playing === voice.id) return;
    if (player.getAttribute("src") !== voice.preview) player.src = voice.preview;
    setPlaying(voice.id);
    void player.play().catch((error: DOMException) => {
      if (error.name === "AbortError") return;
      setPlaying(undefined);
      setPreviewError(true);
    });
  }

  function renderVoices(results: typeof catalog, empty: string) {
    if (!results.length) return <p className="px-2 py-4 text-sm text-muted-foreground">{empty}</p>;
    return results.map(voice => (
      <div key={voice.id} className="flex min-w-0 items-center gap-1 rounded-lg hover:bg-muted/50">
        <Button variant={value === voice.id ? "secondary" : "ghost"} aria-pressed={value === voice.id}
          aria-label={voice.name} className="h-auto sm:h-auto min-w-0 flex-1 flex-col items-start gap-0.5 py-2 whitespace-normal text-left"
          onClick={() => { stopPreview(); onChange(voice.id); setOpen(false); }}>
          <span className="wrap-anywhere">{voice.name}</span>
          <span className="line-clamp-2 wrap-anywhere text-xs font-normal text-muted-foreground">{voice.description}</span>
        </Button>
        {voice.preview && (
          <Button variant="ghost" size="icon-sm" className="mr-1 shrink-0"
            aria-label={`${playing === voice.id ? "Pause" : "Preview"} ${voice.name}`}
            onClick={() => previewVoice(voice)}>
            {playing === voice.id ? <Pause /> : <Play />}
          </Button>
        )}
      </div>
    ));
  }

  const listClass = "min-h-0 space-y-1 overflow-y-auto p-1";
  const searchResults = search ? catalog.filter(voice => `${voice.name} ${voice.description}`.toLowerCase().includes(search)) : catalog;
  const tabs = connected
    ? ["Male", "Female", ...(catalog.some(voice => voice.gender !== "male" && voice.gender !== "female") ? ["Other"] : [])]
    : ["Male", "Female", "ElevenLabs"];
  const activeGroup = tabs.includes(group) ? group : tabs[0];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 border-t pt-4">
      <span className="text-xs font-medium text-muted-foreground">Voice</span>
      <Dialog open={open} onOpenChange={nextOpen => {
        stopPreview();
        if (nextOpen) {
          const gender = selected?.gender?.toLowerCase();
          setGroup(connected
            ? gender === "male" ? "Male" : gender === "female" || !selected ? "Female" : "Other"
            : isElevenVoice(value) ? "ElevenLabs" : selected?.gender ?? "Female");
          setQuery("");
        }
        setOpen(nextOpen);
      }}>
        <DialogTrigger render={<Button variant="outline" className="h-auto sm:h-auto min-h-14 w-full justify-start gap-3 rounded-xl px-3 py-2 text-left" />}>
          <AudioLines aria-hidden="true" className="shrink-0 text-muted-foreground" />
          <span className="grid min-w-0 flex-1 gap-0.5">
            {loadingSelectedVoice ? <span aria-label="Loading ElevenLabs voice" className="block">
              <Skeleton aria-hidden="true" className="h-4 w-24 max-w-full" />
            </span> : <span className="truncate">{selected?.name ?? (isElevenVoice(value) ? "ElevenLabs voice" : "Choose voice")}</span>}
            {selected && <span className="truncate text-xs font-normal text-muted-foreground">{selected.description}</span>}
          </span>
          <ChevronsUpDown aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
        </DialogTrigger>
        <DialogContent className="max-h-[85dvh] sm:max-w-md">
          <DialogHeader className="pr-12"><DialogTitle>Choose a voice</DialogTitle></DialogHeader>
          <div className="flex min-h-0 flex-col gap-3 px-6 pt-1 pb-6">
          <Input aria-label="Search voices" placeholder="Search voices…" type="search" value={query}
            onChange={event => { stopPreview(); setQuery(event.target.value); }} />
          {search ? (
            <div className={listClass}>
              {renderVoices(searchResults, search ? "No matching voices." : "No ElevenLabs voices available.")}
            </div>
          ) : (
            <Tabs value={activeGroup} onValueChange={nextGroup => { stopPreview(); setGroup(nextGroup); }} className="min-h-0">
              <TabsList aria-label="Voice group" className="w-full shrink-0">
                {tabs.map(tab => <TabsTrigger key={tab} value={tab}>{tab}</TabsTrigger>)}
              </TabsList>
              {tabs.map(tab => (
                <TabsContent key={tab} value={tab} className={listClass}>
                  {tab === "ElevenLabs" && restoring && !elevenVoices.length ? (
                    <div role="status" aria-label="Loading ElevenLabs voices" className="grid gap-2 p-1">
                      {[0, 1, 2].map(row => (
                        <div key={row} className="flex items-center justify-between gap-2 px-2 py-2">
                          <div aria-hidden="true" className="grid gap-1.5">
                            <Skeleton className="h-3.5 w-28" />
                            <Skeleton className="h-3 w-20" />
                          </div>
                          <Button variant="ghost" size="icon-sm" disabled aria-label="Preview voice"><Play aria-hidden="true" /></Button>
                        </div>
                      ))}
                    </div>
                  ) : renderVoices(catalog.filter(voice => {
                    const gender = voice.gender?.toLowerCase();
                    if (tab === "ElevenLabs") return isElevenVoice(voice.id);
                    if (tab === "Other") return gender !== "male" && gender !== "female";
                    return gender === tab.toLowerCase();
                  }),
                    tab === "ElevenLabs" ? "Connect ElevenLabs in Audio settings to browse your voices." : "No voices available.")}
                </TabsContent>
              ))}
            </Tabs>
          )}
          {previewError && <p role="status" className="text-xs text-muted-foreground">Couldn’t play this preview.</p>}
          </div>
        </DialogContent>
      </Dialog>
      <audio ref={audio} onEnded={() => setPlaying(undefined)} />
      {(selected?.preview || settings) && (
        <div className="-mx-1 flex flex-wrap items-center gap-1">
          {selected?.preview && <Button variant="ghost" size="xs" onClick={() => previewVoice(selected)}>
            {playing === selected.id ? <Pause /> : <Play />}
            {playing === selected.id ? "Pause" : "Preview"}
          </Button>}
          {settings}
        </div>
      )}
      {!open && previewError && <p role="status" className="text-xs text-muted-foreground">Couldn’t play this preview.</p>}
    </div>
  );
}
