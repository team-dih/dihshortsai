"use client";

import { Player } from "@remotion/player";
import { Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { withPlan } from "@/components/pricing-dialog";
import { showFinishedVideo } from "@/components/social/video-ready-dialog";
import { displayFonts, loadDisplayFont } from "@/fonts/display-fonts";
import { readBackgroundFile } from "@/lib/background-files";
import { bassDropUrl } from "@/lib/bass-drop";
import { payForDeviceWork } from "@/lib/billing/client";
import { minuteCredits } from "@/lib/pricing";
import { builtInMusic } from "@/lib/reddit-story";
import { loadReelMedia, type ReelMediaRequest } from "@/lib/reel-media";
import { reelFps } from "@/lib/reel-timeline";
import { buildTopListTimeline, clipSeconds, resolveTopListStyle, type TopListSettings } from "@/lib/top-list";
import { PreviewSkeleton } from "./editor-layout";
import { TopListComposition, type TopListReelProps } from "./top-list-composition";

type Media = Awaited<ReturnType<typeof loadMedia>>;

/** Every file the video needs, as object URLs: the clips, the narration, music, gameplay and the bass drop. */
async function loadMedia(request: ReelMediaRequest, clipIds: string[]) {
  const shared = await loadReelMedia(request);
  const urls: string[] = [];
  try {
    const clips: Record<string, string> = {};
    for (const id of clipIds) {
      const file = await readBackgroundFile(id);
      if (!file) throw new Error("A clip is no longer saved in this browser. Upload it again in Clips.");
      clips[id] = URL.createObjectURL(file);
      urls.push(clips[id]);
    }
    const bass = await bassDropUrl().catch(() => null);
    return { ...shared, clips, bass, dispose: () => { shared.dispose(); urls.forEach(url => URL.revokeObjectURL(url)); } };
  } catch (error) {
    shared.dispose();
    urls.forEach(url => URL.revokeObjectURL(url));
    throw error;
  }
}

/** Preview and MP4 export for a Top 5 project. */
export function useTopListReel(name: string, settings: TopListSettings, background: ReelMediaRequest["background"], waitingForBackground = false) {
  const timeline = useMemo(() => buildTopListTimeline(settings, reelFps), [settings]);
  const style = useMemo(() => resolveTopListStyle(settings), [settings]);
  const { music, layout } = settings;

  const [fontReady, setFontReady] = useState<string>();
  useEffect(() => {
    let active = true;
    void loadDisplayFont(style.font).then(() => { if (active) setFontReady(style.font); });
    return () => { active = false; };
  }, [style.font]);

  const clipIds = [...new Set(timeline.entries.flatMap(entry => entry.item.video ? [entry.item.video.id] : []))].sort();
  const request: ReelMediaRequest = {
    background: layout === "split" ? background : null,
    imageIds: [],
    audioIds: [...new Set(timeline.voices.map(voice => voice.assetId))].sort(),
    musicId: music.track === "upload" && music.volume > 0 ? music.upload?.id : undefined,
    missingVoiceMessage: "A voiceover clip is missing from this browser. Generate the voiceover again in Voiceover.",
  };
  const key = JSON.stringify([request, clipIds]);
  const [loaded, setLoaded] = useState<{ key: string; media?: Media; error?: string }>();
  useEffect(() => {
    let active = true;
    let media: Media | undefined;
    const [request, clipIds] = JSON.parse(key) as [ReelMediaRequest, string[]];
    loadMedia(request, clipIds).then(result => {
      if (!active) return result.dispose();
      media = result;
      setLoaded({ key, media });
    }).catch((cause: Error) => { if (active) setLoaded({ key, error: cause.message }); });
    return () => { active = false; media?.dispose(); };
  }, [key]);

  const ready = fontReady === style.font && !waitingForBackground;
  const media = ready && loaded?.key === key ? loaded.media : undefined;
  const mediaError = loaded?.key === key ? loaded.error : undefined;

  const props = (assets: Media): TopListReelProps => {
    const musicSrc = music.track === "built-in" ? builtInMusic : music.track === "upload" ? assets.musicSrc : undefined;
    return {
      title: settings.title, style, font: displayFonts[style.font], layout, blur: settings.blur, count: settings.count,
      entries: timeline.entries.map(entry => {
        const video = entry.item.video;
        const src = video && assets.clips[video.id];
        const seconds = clipSeconds(entry.item);
        const trimBefore = Math.round(entry.item.trimStart * reelFps);
        return {
          rank: entry.rank, label: entry.label, from: entry.from, frames: entry.frames,
          volume: entry.item.muted ? 0 : settings.clipVolume / 100,
          video: video && src ? {
            src, width: video.width, height: video.height, trimBefore,
            trimAfter: trimBefore + Math.max(1, Math.round(seconds * reelFps)),
            loop: entry.frames > Math.round(seconds * reelFps) + 1,
          } : null,
        };
      }),
      transitions: timeline.transitions,
      shake: settings.transition.bassBoost,
      gameplay: assets.background && { src: assets.background.src, width: assets.background.width, height: assets.background.height },
      voices: timeline.voices.flatMap(voice => assets.voices[voice.assetId] ? [{ from: voice.from, frames: voice.frames, src: assets.voices[voice.assetId] }] : []),
      bass: settings.transition.bassBoost && assets.bass ? { src: assets.bass, volume: settings.transition.volume / 100 } : null,
      music: musicSrc ? { src: musicSrc, volume: music.volume / 100 } : null,
    };
  };

  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);

  const seconds = timeline.durationInFrames / reelFps;
  const exportCredits = minuteCredits("render", seconds);
  const uploaded = timeline.entries.filter(entry => entry.item.video).length;

  async function exportVideo() {
    if (activeExport.current) return;
    const controller = new AbortController();
    activeExport.current = controller;
    setError("");
    setProgress(0);
    let snapshot: Media | undefined;
    try {
      const { renderMediaOnWeb, canRenderMediaOnWeb } = await import("@remotion/web-renderer");
      const options = { container: "mp4" as const, width: 1080, height: 1920 };
      let support = await canRenderMediaOnWeb(options);
      let audioCodec: "aac" | "opus" = "aac";
      if (!support.canRender && support.issues.some(issue => issue.type === "audio-codec-unsupported")) {
        audioCodec = "opus";
        support = await canRenderMediaOnWeb({ ...options, audioCodec });
      }
      if (!support.canRender) throw new Error(support.issues.map(issue => issue.message).join(" "));
      await loadDisplayFont(style.font);
      snapshot = await loadMedia(request, clipIds);
      controller.signal.throwIfAborted();
      const inputProps = props(snapshot);
      const result = await renderMediaOnWeb({
        composition: { id: "TopListReel", component: TopListComposition, defaultProps: inputProps, width: 1080, height: 1920, fps: reelFps, durationInFrames: timeline.durationInFrames },
        inputProps, container: "mp4", audioCodec, signal: controller.signal,
        onProgress: ({ progress }) => setProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      controller.signal.throwIfAborted();
      await payForDeviceWork("render", seconds);
      showFinishedVideo(blob, name.trim() || "Top 5");
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "MP4 export failed.");
    } finally {
      snapshot?.dispose();
      activeExport.current = null;
      setProgress(null);
    }
  }

  const status = error
    || (uploaded < settings.count ? `${uploaded} of ${settings.count} clips uploaded. Add the rest in Clips.` : "")
    || (timeline.segments && !settings.narration.voiceId ? "No voiceover yet. Choose a voice in Voiceover, or turn it off there." : "")
    || (timeline.missing ? `${timeline.missing} voiceover ${timeline.missing === 1 ? "line is" : "lines are"} not generated yet. Generate them in Voiceover.` : "");

  return {
    exportCredits,
    action: <Button size="lg" className="ml-auto cursor-pointer" disabled={!media || !uploaded || progress !== null} onClick={() => void withPlan(exportVideo, exportCredits)}>
      <Film aria-hidden="true" />{progress === null ? "Generate Video" : `Rendering ${progress}%`}
    </Button>,
    preview: media ? <Player component={TopListComposition} inputProps={props(media)} fps={reelFps}
      compositionWidth={1080} compositionHeight={1920} durationInFrames={timeline.durationInFrames}
      controls style={{ width: "100%", height: "100%" }}
      errorFallback={({ error }) => <p role="alert">Preview unavailable: {error.message}</p>} />
      : mediaError ? <p role="alert" className="px-3 text-sm text-destructive">{mediaError}</p>
      : <PreviewSkeleton />,
    status,
  };
}
