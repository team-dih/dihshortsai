"use client";

import { Player } from "@remotion/player";
import { Film } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { readBackgroundFile } from "@/lib/background-files";
import { captionPages, resolveCaptionStyle, type CaptionsSettings } from "@/lib/captions";
import { reelFps } from "@/lib/reel-timeline";
import { CaptionsComposition, type CaptionsReelProps } from "./captions-composition";
import { PreviewSkeleton } from "./editor-layout";
import { payForDeviceWork } from "@/lib/billing/client";
import { minuteCredits } from "@/lib/pricing";
import { withPlan } from "@/components/pricing-dialog";
import { showFinishedVideo } from "@/components/social/video-ready-dialog";

/** Preview and MP4 export for an Auto Captions project. */
export function useCaptionsReel(name: string, settings: CaptionsSettings) {
  const video = settings.video;
  const [source, setSource] = useState<{ id: string; src?: string; error?: string }>();
  useEffect(() => {
    if (!video) return;
    let active = true;
    let src: string | undefined;
    readBackgroundFile(video.id).then(file => {
      if (!active) return;
      if (!file) return setSource({ id: video.id, error: "This video is no longer saved in this browser. Upload it again in Video." });
      src = URL.createObjectURL(file);
      setSource({ id: video.id, src });
    }, () => { if (active) setSource({ id: video.id, error: "The video could not be read from this browser’s storage." }); });
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [video]);

  const { preset, style: overrides } = settings;
  const style = useMemo(() => resolveCaptionStyle({ preset, style: overrides }), [preset, overrides]);
  const pages = useMemo(() => captionPages(settings.words, style), [settings.words, style]);
  const src = video && source?.id === video.id ? source.src : undefined;
  const inputProps: CaptionsReelProps = {
    video: video && src ? { src, width: video.width, height: video.height, fit: settings.fit } : null,
    pages, style,
  };
  const durationInFrames = Math.max(1, Math.round((video?.durationSeconds ?? 1) * reelFps));

  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const activeExport = useRef<AbortController | null>(null);
  useEffect(() => () => activeExport.current?.abort(), []);

  const exportCredits = minuteCredits("render", durationInFrames / reelFps);

  async function exportVideo() {
    if (activeExport.current || !inputProps.video) return;
    const controller = new AbortController();
    activeExport.current = controller;
    setError("");
    setProgress(0);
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
      const result = await renderMediaOnWeb({
        composition: { id: "CaptionsReel", component: CaptionsComposition, defaultProps: inputProps, width: 1080, height: 1920, fps: reelFps, durationInFrames },
        inputProps, container: "mp4", audioCodec, signal: controller.signal,
        onProgress: ({ progress }) => setProgress(Math.round(progress * 100)),
      });
      const blob = await result.getBlob();
      controller.signal.throwIfAborted();
      await payForDeviceWork("render", durationInFrames / reelFps);
      // Preview, download, or post it to connected accounts.
      showFinishedVideo(blob, (name.trim() || "Captioned video"));
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "MP4 export failed.");
    } finally {
      activeExport.current = null;
      setProgress(null);
    }
  }

  const sourceError = video && source?.id === video.id ? source.error : undefined;
  return {
    exportCredits,
    action: <Button size="lg" className="ml-auto cursor-pointer" disabled={!inputProps.video || progress !== null} onClick={() => void withPlan(exportVideo, exportCredits)}>
      <Film aria-hidden="true" />{progress === null ? "Generate Video" : `Rendering ${progress}%`}
    </Button>,
    preview: !video ? <p className="px-6 text-sm text-muted-foreground">Upload a video to preview your captions.</p>
      : inputProps.video ? <Player component={CaptionsComposition} inputProps={inputProps} fps={reelFps}
        compositionWidth={1080} compositionHeight={1920} durationInFrames={durationInFrames}
        controls style={{ width: "100%", height: "100%" }}
        errorFallback={({ error }) => <p role="alert">Preview unavailable: {error.message}</p>} />
      : sourceError ? <p role="alert" className="px-3 text-sm text-destructive">{sourceError}</p>
      : <PreviewSkeleton />,
    status: error || (video && !settings.words.length ? "No captions yet. Generate them in Captions." : ""),
  };
}
