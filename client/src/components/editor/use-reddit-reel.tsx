"use client";

import { Player } from "@remotion/player";
import { Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { captionPages, resolveCaptionStyle } from "@/lib/captions";
import { loadReelMedia, type ReelMediaRequest } from "@/lib/reel-media";
import { reelFps } from "@/lib/reel-timeline";
import { buildRedditTimeline, hasPostCard, builtInMusic, defaultCardStyle, redditCaptionBase, toCaptions, type RedditSettings } from "@/lib/reddit-story";
import { PreviewSkeleton } from "./editor-layout";
import { RedditComposition, type RedditReelProps } from "./reddit-composition";
import { payForDeviceWork } from "@/lib/billing/client";
import { minuteCredits } from "@/lib/pricing";
import { withPlan } from "@/components/pricing-dialog";
import { showFinishedVideo } from "@/components/social/video-ready-dialog";

type Media = Awaited<ReturnType<typeof loadReelMedia>>;

/** Preview and MP4 export for a Reddit Story project. */
export function useRedditReel(name: string, settings: RedditSettings, background: ReelMediaRequest["background"], waitingForBackground = false) {
  const timeline = useMemo(() => buildRedditTimeline(settings, reelFps), [settings]);
  const card = useMemo(() => ({ ...defaultCardStyle, ...settings.card }), [settings.card]);
  const { captions: captionSettings, music } = settings;
  const captions = useMemo(() => {
    if (!captionSettings.enabled) return null;
    const style = resolveCaptionStyle(captionSettings, redditCaptionBase);
    const title = captionSettings.start === "start" ? captionPages(toCaptions(timeline.titleWords), style) : [];
    return { style, pages: [...title, ...captionPages(toCaptions(timeline.storyWords), style)] };
  }, [captionSettings, timeline]);

  const request: ReelMediaRequest = {
    background,
    imageIds: [],
    audioIds: [...new Set(timeline.clips.map(clip => clip.assetId))].sort(),
    musicId: music.track === "upload" && music.volume > 0 ? music.upload?.id : undefined,
    missingVoiceMessage: "A narration clip is missing from this browser. Generate narration again in Narration.",
  };
  const key = JSON.stringify(request);
  const [loaded, setLoaded] = useState<{ key: string; media?: Media; error?: string }>();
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

  const media = !waitingForBackground && loaded?.key === key ? loaded.media : undefined;
  const mediaError = loaded?.key === key ? loaded.error : undefined;
  const musicSrc = (assets: Media) => music.track === "built-in" ? builtInMusic : music.track === "upload" ? assets.musicSrc : undefined;
  const props = (assets: Media): RedditReelProps => {
    const src = musicSrc(assets);
    return {
      post: hasPostCard(settings) ? settings.post : null, card, postEndFrame: timeline.postEndFrame, background: assets.background,
      clips: timeline.clips, voices: assets.voices, captions,
      music: src ? { src, volume: music.volume / 100 } : null,
    };
  };
  const hasContent = Boolean((hasPostCard(settings) && settings.post.title.trim()) || settings.story.trim());

  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);

  const exportCredits = minuteCredits("render", timeline.durationInFrames / reelFps);

  async function exportVideo() {
    if (activeExport.current) return;
    const controller = new AbortController();
    activeExport.current = controller;
    setError("");
    setProgress(0);
    let snapshot: Media | undefined;
    try {
      const { renderMediaOnWeb, canRenderMediaOnWeb } = await import("@remotion/web-renderer");
      const muted = !timeline.clips.length && (music.track === "off" || music.volume === 0);
      const options = { container: "mp4" as const, width: 1080, height: 1920, muted };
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
        composition: { id: "RedditReel", component: RedditComposition, defaultProps: inputProps, width: 1080, height: 1920, fps: reelFps, durationInFrames: timeline.durationInFrames },
        inputProps, container: "mp4", muted, audioCodec, signal: controller.signal,
        onProgress: ({ progress }) => setProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      controller.signal.throwIfAborted();
      await payForDeviceWork("render", timeline.durationInFrames / reelFps);
      // Preview, download, or post it to connected accounts.
      showFinishedVideo(blob, (name.trim() || "Story"));
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "MP4 export failed.");
    } finally {
      snapshot?.dispose();
      activeExport.current = null;
      setProgress(null);
    }
  }

  const voiceStatus = !timeline.segments ? ""
    : !settings.narration.voiceId ? "No narrator yet: the preview uses estimated timing. Choose a voice in Narration."
    : timeline.missing ? `${timeline.missing} of ${timeline.segments} narration ${timeline.segments === 1 ? "part is" : "parts are"} not generated yet. Generate narration in Narration.`
    : "";
  return {
    timeline,
    exportCredits,
    action: <Button size="lg" className="ml-auto cursor-pointer" disabled={!media || !hasContent || progress !== null} onClick={() => void withPlan(exportVideo, exportCredits)}>
      <Film aria-hidden="true" />{progress === null ? "Generate Video" : `Rendering ${progress}%`}
    </Button>,
    preview: media ? <Player component={RedditComposition} inputProps={props(media)} fps={reelFps}
      compositionWidth={1080} compositionHeight={1920} durationInFrames={timeline.durationInFrames}
      controls style={{ width: "100%", height: "100%" }}
      errorFallback={({ error }) => <p role="alert">Preview unavailable: {error.message}</p>} />
      : mediaError ? <p role="alert" className="px-3 text-sm text-destructive">{mediaError}</p>
      : <PreviewSkeleton />,
    status: error || voiceStatus,
  };
}
