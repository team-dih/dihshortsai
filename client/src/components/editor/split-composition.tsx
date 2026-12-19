import type { TikTokPage } from "@remotion/captions";
import { Video } from "@remotion/media";
import { AbsoluteFill } from "remotion";

import type { CaptionStyle } from "@/lib/captions";
import { placeInBox, splitBoxes, type SplitSettings } from "@/lib/split-screen";
import { CaptionsLayer } from "./captions-composition";

export type SplitReelProps = {
  video: { src: string; width: number; height: number; fit: "cover" | "contain" } | null;
  /** Gameplay with its own framing (zoom and focus point, as saved by the background picker). */
  gameplay: { src: string; width: number; height: number; focus: { zoom: number; x: number; y: number } } | null;
  layout: Pick<SplitSettings, "clipShare" | "clipOnTop" | "focus" | "divider">;
  gameplayVolume: number;
  pages: TikTokPage[];
  style: CaptionStyle;
};

export function SplitComposition({ video, gameplay, layout, gameplayVolume, pages, style }: SplitReelProps) {
  const boxes = splitBoxes(layout);
  const clip = video && placeInBox(video, boxes.clip, video.fit, layout.focus);
  const game = gameplay && placeInBox(gameplay, boxes.gameplay, "cover", gameplay.focus);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <div style={{ position: "absolute", ...boxes.gameplay, overflow: "hidden", backgroundColor: "#14171c" }}>
        {gameplay && game && <Video src={gameplay.src} loop objectFit="fill" volume={gameplayVolume} muted={gameplayVolume === 0}
          style={{ position: "absolute", ...game }} />}
      </div>
      <div style={{ position: "absolute", ...boxes.clip, overflow: "hidden" }}>
        {video && clip && <Video src={video.src} objectFit="fill" style={{ position: "absolute", ...clip }} />}
      </div>
      {layout.divider.width > 0 && <div style={{
        position: "absolute", left: 0, width: 1080, top: boxes.seam - layout.divider.width / 2, height: layout.divider.width,
        backgroundColor: layout.divider.color,
      }} />}
      <CaptionsLayer pages={pages} style={style} />
    </AbsoluteFill>
  );
}
