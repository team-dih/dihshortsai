"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useElevenLabs, isElevenVoice } from "@/lib/elevenlabs";
import { voices } from "@/lib/speech-config";
import { useEffect, useRef, useState } from "react";

export function VoiceSelector({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const elevenVoices = useElevenLabs(state => state.voices);
  const elevenVoice = elevenVoices.find(voice => "eleven:" + voice.voice_id === value);
  const selected = voices.find(voice => voice.id === value);
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<string>(selected?.gender ?? "Female");
  const preview = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => {
    preview.current?.pause();
    preview.current = null;
  }, [open, group]);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <span className="text-sm font-medium">Voice</span>
      <Dialog open={open} onOpenChange={(nextOpen) => {
        if (nextOpen) setGroup(isElevenVoice(value) ? "ElevenLabs" : selected?.gender ?? "Female");
        setOpen(nextOpen);
      }}>
        <DialogTrigger render={<Button variant="outline" className="max-w-full justify-self-start" />}>
          <span className="truncate">
            {elevenVoice?.name ?? selected?.name ?? (isElevenVoice(value) ? "ElevenLabs voice" : "Choose voice")}
          </span>
        </DialogTrigger>
        <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-md" onPlayCapture={event => {
          const audio = event.target;
          if (audio instanceof HTMLAudioElement && preview.current !== audio) {
            preview.current?.pause();
            preview.current = audio;
          }
        }}>
          <DialogHeader className="shrink-0 pr-8"><DialogTitle>Choose a voice</DialogTitle></DialogHeader>
          <Tabs value={group} onValueChange={setGroup} className="min-h-0 min-w-0">
            <TabsList aria-label="Voice group" className="w-full shrink-0">
              {["Male", "Female", "ElevenLabs"].map(group => <TabsTrigger key={group} value={group}>{group}</TabsTrigger>)}
            </TabsList>
            <TabsContent value="ElevenLabs" className="min-h-0 space-y-3 overflow-y-auto p-1">
              {!elevenVoices.length && <p className="text-sm text-muted-foreground">Connect an ElevenLabs key with available voices in Audio settings.</p>}
              {elevenVoices.map(voice => (
                <div key={voice.voice_id} className="grid grid-cols-1 gap-2 rounded-lg border p-3">
                  <Button variant={value === "eleven:" + voice.voice_id ? "secondary" : "ghost"}
                    aria-pressed={value === "eleven:" + voice.voice_id} className="h-auto min-h-8 justify-start wrap-anywhere whitespace-normal text-left"
                    onClick={() => { onChange("eleven:" + voice.voice_id); setOpen(false); }}>{voice.name}</Button>
                  <audio controls preload="none" className="h-9 w-full"
                    aria-label={`Preview ${voice.name}`} src={voice.preview_url || undefined} />
                  {!voice.preview_url && <p className="text-sm text-muted-foreground">No preview sample available.</p>}
                </div>
              ))}
            </TabsContent>
            {["Male", "Female"].map(group => (
            <TabsContent key={group} value={group} className="min-h-0 space-y-3 overflow-y-auto p-1">
                {[
                  ...voices.filter(voice => voice.gender === group).map(voice => ({
                    id: voice.id, name: voice.name, preview: `https://vms.cdn.speechify.com/previews/${voice.preview}.mp3`,
                  })),
                  ...elevenVoices.filter(voice => voice.gender === group.toLowerCase()).map(voice => ({
                    id: "eleven:" + voice.voice_id, name: voice.name, preview: voice.preview_url,
                  })),
                ].sort((a, b) => a.name.localeCompare(b.name)).map(voice => (
                  <div key={voice.id} className="grid grid-cols-1 gap-2 rounded-lg border p-3">
                    <Button variant={value === voice.id ? "secondary" : "ghost"} aria-pressed={value === voice.id}
                      className="h-auto min-h-8 justify-start whitespace-normal text-left" onClick={() => { onChange(voice.id); setOpen(false); }}>
                      <span className="min-w-0 wrap-anywhere">{voice.name}</span>
                      {isElevenVoice(voice.id) && <span className="ml-auto shrink-0 text-xs text-muted-foreground">ElevenLabs</span>}
                    </Button>
                    {voice.preview ? <audio controls preload="none" className="h-9 w-full" aria-label={`Preview ${voice.name}`}
                      src={voice.preview} /> : <p className="text-sm text-muted-foreground">No preview sample available.</p>}
                  </div>
                ))}
              </TabsContent>
            ))}
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}

