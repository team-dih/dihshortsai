"use client";

import { AudioLines, LoaderCircle, Pause, Play, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MessageAction } from "./message-action";
import { showSpeechifyNotice } from "./speechify-notice";
import { validVoice } from "@/lib/speech-config";
import { withPlan } from "@/components/pricing-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useElevenLabs } from "@/lib/elevenlabs";
import { formatCredits } from "@/lib/pricing";
import { generateMessageAudio, messageAudioHint, voiceoverCredits } from "@/lib/message-audio";
import type { SpeechSettings } from "@/lib/speech-config";
import { readVoiceClip } from "@/lib/voice-clips";
import { effectSpeed, voiceClipId, type VoiceEffect } from "@/lib/voice-effects";
import type { MessageAudioRef } from "@/types/fake_text";

export function MessageAudioControl({ text, voiceId, settings, effect, audio, outdated, batchBusy, onSave }: {
  settings?: SpeechSettings;
  /** Speed and pitch of the speaker, so the clip plays as it will in the video. */
  effect?: VoiceEffect;
  text: string;
  voiceId: string;
  audio?: MessageAudioRef;
  outdated?: boolean;
  batchBusy: boolean;
  onSave: (reference: MessageAudioRef) => void;
}) {
  const player = useRef<HTMLAudioElement>(null);
  const elevenConnected = useElevenLabs(state => state.connected);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState<{ id: string; url?: string }>();
  const assetId = audio && voiceClipId(audio.assetId, effect);
  const clip = loaded?.id === assetId ? loaded : undefined;
  const url = clip?.url;
  const generating = busy || batchBusy;
  const loading = Boolean(assetId && !clip);
  const hint = !text.trim() ? "Write a message to generate audio." : messageAudioHint(text, voiceId, elevenConnected);

  useEffect(() => {
    if (!assetId) return;
    let active = true;
    let objectUrl: string | undefined;
    readVoiceClip(assetId).then(blob => {
      if (!active) return;
      if (blob) objectUrl = URL.createObjectURL(blob);
      setLoaded({ id: assetId, url: objectUrl });
    }).catch(() => { if (active) setLoaded({ id: assetId }); });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assetId]);

  async function generate() {
    if (generating || loading || hint) return;
    if (validVoice(voiceId)) showSpeechifyNotice();
    player.current?.pause();
    setBusy(true);
    setError("");
    try {
      const { assetId, durationSeconds } = await generateMessageAudio(text, voiceId, settings, Boolean(audio));
      onSave({ assetId, durationSeconds });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Audio generation failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePlayback() {
    const element = player.current;
    if (!element) return;
    if (!element.paused) {
      element.pause();
      return;
    }
    setError("");
    try {
      await element.play();
    } catch {
      setError("Could not play this clip.");
    }
  }

  const label = generating ? "Generating audio" : loading ? "Loading audio" : url ? "Regenerate audio" : "Generate audio";
  const credits = voiceoverCredits(text, voiceId);
  const status = error || (clip && !url ? "Saved audio is unavailable. Generate it again." : "");
  return (
    <>
      {(generating || loading) && !url && <Skeleton aria-hidden="true" className="mx-0.5 h-3.5 w-9" />}
      {url && audio && (
        <>
          <audio key={url} ref={player} preload="none" aria-label="Generated message audio" src={url}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
          <MessageAction label={playing ? "Pause audio" : "Play audio"} onClick={() => void togglePlayback()}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </MessageAction>
          <span className="px-0.5 text-xs tabular-nums text-muted-foreground">{(audio.durationSeconds / effectSpeed(effect)).toFixed(1)} s</span>
        </>
      )}
      <MessageAction label={label} tooltip={hint || (credits && !generating && !loading ? `${label} · ${formatCredits(credits)}` : label)} disabled={generating || loading || Boolean(hint)} onClick={() => void withPlan(generate, credits)}>
        {generating || loading ? <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" /> : url ? <RotateCw aria-hidden="true" /> : <AudioLines aria-hidden="true" />}
      </MessageAction>
      {outdated && !generating && <span className="px-1 text-xs text-muted-foreground">Audio outdated</span>}
      {generating && <span role="status" className="sr-only">Generating message audio</span>}
      {status && <p role="alert" className="basis-full px-1 text-xs text-destructive">{status}</p>}
    </>
  );
}
