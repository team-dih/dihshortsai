"use client";

import { Player } from "@remotion/player";
import { Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PreviewSkeleton } from "./editor-layout";
import { loadReelMedia, type ReelMediaRequest } from "@/lib/reel-media";
import { buildReelTimeline, messageFont, defaultChatBorderRadius, defaultMessageEasing, defaultVoiceEndTrimMs, reelFps } from "@/lib/reel-timeline";
import type { VideoProject } from "@/types/fake_text";
import { MessageComposition, type ReelProps } from "./reel-composition";

import { buildChoiceTimeline } from "@/lib/choice-reel";
import { payForDeviceWork } from "@/lib/billing/client";
import { minuteCredits } from "@/lib/pricing";
import { withPlan } from "@/components/pricing-dialog";
import { showFinishedVideo } from "@/components/social/video-ready-dialog";

type Media = Awaited<ReturnType<typeof loadReelMedia>>;

export function useReel(project: VideoProject, background: ReelMediaRequest["background"], waitingForBackground = false) {
  const [loaded, setLoaded] = useState<{ key: string; media?: Media; error?: string }>();
  const [renderer, setRenderer] = useState<typeof import("./reel-with-media")>();
  const imageRatios = loaded?.media?.imageRatios;
  const trimVoiceEndMs = project.appearence.trimVoiceEndMs ?? defaultVoiceEndTrimMs;
  const textWeight = project.appearence.textWeight;
  const voiceEffects = useMemo(() => Object.fromEntries(project.participants.map(person => [person.role, person.effects])), [project.participants]);
  const timeline = useMemo(() => {
    const canvas = document.createElement("canvas").getContext("2d")!;
    canvas.font = messageFont(project.appearence.textSize, textWeight);
    const timeline = buildReelTimeline(project.messages, text => canvas.measureText(text).width,
      project.appearence.chatWidth, project.appearence.messageTransitionMs, project.appearence.textSize, imageRatios, project.appearence.messageDelayMs, trimVoiceEndMs, voiceEffects);
    return { ...timeline, textWeight };
  }, [project.messages, project.appearence.chatWidth, project.appearence.messageTransitionMs, project.appearence.textSize, imageRatios, project.appearence.messageDelayMs, trimVoiceEndMs, textWeight, voiceEffects]);
  const settings = project.choiceSettings ?? {};
  const choiceTimeline = project.rounds && buildChoiceTimeline(project.rounds, settings);
  const durationInFrames = choiceTimeline?.durationInFrames ?? timeline.durationInFrames;
  const needsNarration = settings.voiceId && settings.narrationEnabled !== false && choiceTimeline?.cues.some(cue => !cue.narration);
  const voiceIds = choiceTimeline ? choiceTimeline.cues.flatMap(cue => cue.narration ? [cue.narration.assetId] : [])
    : project.audio.voiceover === false ? [] : timeline.narration.map(cue => cue.assetId);
  const request: ReelMediaRequest = {
    background,
    imageIds: [...new Set(project.rounds ? project.rounds.flatMap(round => round.choices.flatMap(choice => choice.imageId ? [choice.imageId] : [])) : project.messages.flatMap(message => message.image ? [message.image.id] : []))].sort(),
    audioIds: [...new Set(voiceIds)].sort(),
    musicId: choiceTimeline && settings.music === "upload" && settings.musicVolume !== 0 ? settings.upload?.id : undefined,
    choiceReel: !!choiceTimeline,
  };
  const key = JSON.stringify(request);
  const needsRenderer = Boolean(choiceTimeline || background || request.audioIds.length || timeline.booms.length);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);
  // Load codecs alongside the assets. A silent conversation only needs the shared chat layer.
  const [rendererError, setRendererError] = useState<string>();
  useEffect(() => {
    if (!needsRenderer || renderer) return;
    let active = true;
    import("./reel-with-media").then(
      module => { if (active) setRenderer(module); },
      error => { if (active) setRendererError(error.message); },
    );
    return () => { active = false; };
  }, [needsRenderer, renderer]);
  useEffect(() => {
    let active = true;
    let media: Media | undefined;
    loadReelMedia(JSON.parse(key)).then(result => {
      if (!active) return result.dispose();
      media = result;
      setLoaded({ key, media });
    }).catch((cause: Error) => { if (active) setLoaded({ key, error: cause.message }); });
    return () => { active = false; media?.dispose(); };
  }, [key]);

  const PreviewComposition = renderer?.ReelComposition ?? MessageComposition;
  const media = !waitingForBackground && (!needsRenderer || renderer) && loaded?.key === key ? loaded.media : undefined;
  const mediaError = needsRenderer && !renderer && rendererError ? rendererError : loaded?.key === key ? loaded.error : undefined;
  const props = (assets: Media): ReelProps => ({
    choice: choiceTimeline && project.rounds ? { rounds: project.rounds, timeline: choiceTimeline, settings, musicSrc: assets.musicSrc } : undefined,
    background: assets.background, voices: assets.voices, timeline,
    images: assets.images, borderRadius: project.appearence.borderRadius ?? defaultChatBorderRadius, boomVolume: (project.audio.boomVolume ?? 100) / 100,
    contact: project.participants.find(person => person.role === "incomming") ?? project.participants[0],
    position: project.appearence.chatPosition ?? "top",
    messageEasing: project.appearence.messageEasing ?? defaultMessageEasing,
    contactHeader: project.appearence.contactHeader ?? "first",
  });

  const exportCredits = minuteCredits("render", durationInFrames / reelFps);

  async function exportVideo() {
    if (activeExport.current) return;
    const controller = new AbortController();
    activeExport.current = controller;
    setError("");
    setProgress(0);
    let snapshot: Media | undefined;
    try {
      const [{ renderMediaOnWeb, canRenderMediaOnWeb }, { ReelComposition }] = await Promise.all([
        import("@remotion/web-renderer"),
        import("./reel-with-media"),
      ]);
      const hasSound = choiceTimeline
        ? (settings.music !== "off" && settings.musicVolume !== 0) || settings.effectsVolume !== 0 || voiceIds.length > 0
        : voiceIds.length > 0 || (timeline.booms.length > 0 && (project.audio.boomVolume ?? 100) > 0);
      const options = { container: "mp4" as const, width: 1080, height: 1920, muted: !hasSound };
      let support = await canRenderMediaOnWeb(options);
      let audioCodec: "aac" | "opus" = "aac";
      if (!support.canRender && support.issues.some(issue => issue.type === "audio-codec-unsupported")) {
        audioCodec = "opus";
        support = await canRenderMediaOnWeb({ ...options, audioCodec });
      }
      if (!support.canRender) throw new Error(support.issues.map(issue => issue.message).join(" "));
      snapshot = await loadReelMedia(request);
      controller.signal.throwIfAborted();
      const inputProps = props(snapshot);
      const result = await renderMediaOnWeb({
        composition: { id: "MessageReel", component: ReelComposition, defaultProps: inputProps, width: 1080, height: 1920, fps: reelFps, durationInFrames },
        inputProps, container: "mp4", muted: options.muted, audioCodec, signal: controller.signal,
        onProgress: ({ progress }) => setProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      controller.signal.throwIfAborted();
      await payForDeviceWork("render", durationInFrames / reelFps);
      // Preview, download, or post it to connected accounts.
      showFinishedVideo(blob, (project.name.trim() || "Message reel"));
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "MP4 export failed.");
    } finally {
      snapshot?.dispose();
      activeExport.current = null;
      setProgress(null);
    }
  }

  return {
    exportCredits,
    action: <Button size="lg" className="ml-auto cursor-pointer" disabled={!media || !(project.rounds ?? timeline.bubbles).length || progress !== null} onClick={() => void withPlan(exportVideo, exportCredits)}>
      <Film aria-hidden="true" />{progress === null ? "Generate Video" : `Rendering ${progress}%`}
    </Button>,
    preview: media ? <Player component={PreviewComposition} inputProps={props(media)} fps={reelFps}
      compositionWidth={1080} compositionHeight={1920} durationInFrames={durationInFrames}
      controls style={{ width: "100%", height: "100%" }}
      errorFallback={({ error }) => <p role="alert">Preview unavailable: {error.message}</p>}
    /> : mediaError ? <p role="alert" className="px-3 text-sm text-destructive">{mediaError}</p>
      : <PreviewSkeleton />,
    status: error || (needsNarration ? "Some rounds have no current narration. Generate narration in Audio to include them in the voiceover."
      : project.audio.voiceover !== false && project.messages.some(message => message.text.trim() && !message.audio)
        ? "Messages without generated audio use silent reading time." : ""),
  };
}
