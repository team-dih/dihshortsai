"use client";

import { Player } from "@remotion/player";
import { Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { withPlan } from "@/components/pricing-dialog";
import { showFinishedVideo } from "@/components/social/video-ready-dialog";
import { readBackgroundFile } from "@/lib/background-files";
import { payForDeviceWork } from "@/lib/billing/client";
import { captionPages, resolveCaptionStyle, type CaptionsSettings } from "@/lib/captions";
import { minuteCredits } from "@/lib/pricing";
import { loadReelMedia, type ReelMediaRequest } from "@/lib/reel-media";
import { reelFps } from "@/lib/reel-timeline";
import { splitBoxes, type SplitSettings } from "@/lib/split-screen";
import { PreviewSkeleton } from "./editor-layout";
import { SplitComposition, type SplitReelProps } from "./split-composition";

type Media = { clip: string; gameplay: { src: string; width: number; height: number } | null; dispose: () => void };

async function loadMedia(clipId: string, background: ReelMediaRequest["background"]): Promise<Media> {
  const file = await readBackgroundFile(clipId);
  if (!file) throw new Error("This clip is no longer saved in this browser. Upload it again in Video.");
  const shared = await loadReelMedia({ background, imageIds: [], audioIds: [] });
  const clip = URL.createObjectURL(file);
  return {
    clip,
    // Only the gameplay's shape is needed: the composition fits it into its half.
    gameplay: shared.background && { src: shared.background.src, width: shared.background.width, height: shared.background.height },
    dispose: () => { shared.dispose(); URL.revokeObjectURL(clip); },
  };
}

/** Preview and MP4 export for a Split Screen project. */
export function useSplitReel(name: string, captions: CaptionsSettings, split: SplitSettings, background: ReelMediaRequest["background"]) {
  const video = captions.video;
  const { preset, style: overrides } = captions;
  // Captions sit on the seam unless moved.
  const seam = Math.round((splitBoxes(split).seam / 1920) * 100);
  const style = useMemo(() => resolveCaptionStyle({ preset, style: overrides }, { position: seam }), [preset, overrides, seam]);
  const pages = useMemo(() => captionPages(captions.words, style), [captions.words, style]);

  const key = JSON.stringify([video?.id ?? null, background]);
  const [loaded, setLoaded] = useState<{ key: string; media?: Media; error?: string }>();
  useEffect(() => {
    const [clipId, background] = JSON.parse(key) as [string | null, ReelMediaRequest["background"]];
    if (!clipId) return;
    let active = true;
    let media: Media | undefined;
    loadMedia(clipId, background).then(result => {
      if (!active) return result.dispose();
      media = result;
      setLoaded({ key, media });
    }).catch((cause: Error) => { if (active) setLoaded({ key, error: cause.message }); });
    return () => { active = false; media?.dispose(); };
  }, [key]);

  const media = loaded?.key === key ? loaded.media : undefined;
  const mediaError = loaded?.key === key ? loaded.error : undefined;
  const props = (assets: Media): SplitReelProps => ({
    video: video ? { src: assets.clip, width: video.width, height: video.height, fit: captions.fit } : null,
    gameplay: assets.gameplay && background ? {
      ...assets.gameplay, focus: { zoom: background.crop.zoom, x: background.crop.horizontal, y: background.crop.vertical },
    } : null,
    layout: split, gameplayVolume: split.gameplayVolume / 100, pages, style,
  });
  const durationInFrames = Math.max(1, Math.round((video?.durationSeconds ?? 1) * reelFps));

  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);
  const exportCredits = minuteCredits("render", durationInFrames / reelFps);

  async function exportVideo() {
    if (activeExport.current || !video) return;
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
      snapshot = await loadMedia(video.id, background);
      controller.signal.throwIfAborted();
      const inputProps = props(snapshot);
      const result = await renderMediaOnWeb({
        composition: { id: "SplitReel", component: SplitComposition, defaultProps: inputProps, width: 1080, height: 1920, fps: reelFps, durationInFrames },
        inputProps, container: "mp4", audioCodec, signal: controller.signal,
        onProgress: ({ progress }) => setProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      controller.signal.throwIfAborted();
      await payForDeviceWork("render", durationInFrames / reelFps);
      showFinishedVideo(blob, name.trim() || "Split screen");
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
    action: <Button size="lg" className="ml-auto cursor-pointer" disabled={!media || progress !== null} onClick={() => void withPlan(exportVideo, exportCredits)}>
      <Film aria-hidden="true" />{progress === null ? "Generate Video" : `Rendering ${progress}%`}
    </Button>,
    preview: !video ? <p className="px-6 text-sm text-muted-foreground">Upload a clip to preview your split screen.</p>
      : media ? <Player component={SplitComposition} inputProps={props(media)} fps={reelFps}
        compositionWidth={1080} compositionHeight={1920} durationInFrames={durationInFrames}
        controls style={{ width: "100%", height: "100%" }}
        errorFallback={({ error }) => <p role="alert">Preview unavailable: {error.message}</p>} />
      : mediaError ? <p role="alert" className="px-3 text-sm text-destructive">{mediaError}</p>
      : <PreviewSkeleton />,
    status: error
      || (!background ? "Pick the gameplay in Gameplay." : "")
      || (video && !captions.words.length ? "No captions yet. Generate them in Transcript, or leave the video uncaptioned." : ""),
  };
}
