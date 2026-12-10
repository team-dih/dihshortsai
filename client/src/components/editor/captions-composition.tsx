import type { TikTokPage } from "@remotion/captions";
import { Video } from "@remotion/media";
import type { CSSProperties } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";

import { captionFonts, type CaptionStyle } from "@/lib/captions";
import { textOutline } from "@/lib/text-outline";

export type CaptionsReelProps = {
  video: { src: string; width: number; height: number; fit: "cover" | "contain" } | null;
  pages: TikTokPage[];
  style: CaptionStyle;
};

/** How long the last words of a page stay up when nothing follows them. */
const lingerMs = 700;

/** The caption page being spoken at the current frame, drawn over whatever is below it. */
export function CaptionsLayer({ pages, style }: { pages: TikTokPage[]; style: CaptionStyle }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const page = pages.findLast(item => item.startMs <= ms);
  const lastToken = page?.tokens.at(-1);
  const visible = page && lastToken && ms < Math.min(page.startMs + page.durationMs, lastToken.toMs + lingerMs);
  return visible ? <Page page={page} style={style} ms={ms} frame={frame} fps={fps} /> : null;
}

export function CaptionsComposition({ video, pages, style }: CaptionsReelProps) {
  let layer: CSSProperties | undefined;
  if (video) {
    const scale = (video.fit === "cover" ? Math.max : Math.min)(1080 / video.width, 1920 / video.height);
    const width = video.width * scale;
    const height = video.height * scale;
    layer = { position: "absolute", width, height, left: (1080 - width) / 2, top: (1920 - height) / 2 };
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {video && <Video src={video.src} objectFit="fill" style={layer} />}
      <CaptionsLayer pages={pages} style={style} />
    </AbsoluteFill>
  );
}

function Page({ page, style, ms, frame, fps }: { page: TikTokPage; style: CaptionStyle; ms: number; frame: number; fps: number }) {
  // The word being spoken: the latest one that has started, so short gaps do not flicker.
  const activeIndex = page.tokens.findLastIndex(token => token.fromMs <= ms);
  const tokens = style.mode === "word" ? page.tokens.slice(Math.max(0, activeIndex), Math.max(0, activeIndex) + 1) : page.tokens;
  const popFrom = style.mode === "word" ? page.tokens[Math.max(0, activeIndex)].fromMs : page.startMs;
  const pop = style.animate
    ? spring({ frame: frame - Math.round((popFrom / 1000) * fps), fps, config: { damping: 14, stiffness: 220, mass: 0.6 }, durationInFrames: 8 })
    : 1;
  const outline = textOutline(style.outlineWidth, style.outlineColor);
  const glow = `0 0 18px ${style.accentColor}, 0 0 36px ${style.accentColor}`;
  const text = (value: string) => (style.uppercase ? value.toLocaleUpperCase() : value).trim();

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start" }}>
      <div style={{
        position: "absolute", top: `${style.position}%`, left: 70, right: 70,
        display: "flex", justifyContent: "center",
        transform: `translateY(-50%) scale(${0.8 + 0.2 * pop})`,
      }}>
        <div style={{
          display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center",
          columnGap: style.mode === "box" ? 6 : Math.round(style.size * 0.24), rowGap: 8,
          maxWidth: 940, textAlign: "center",
          fontFamily: captionFonts[style.font], fontWeight: style.weight, fontSize: style.size, lineHeight: 1.12,
          ...(style.mode === "box" && { backgroundColor: style.boxColor, borderRadius: 26, padding: "18px 22px" }),
        }}>
          {tokens.map((token, index) => {
            const tokenIndex = style.mode === "word" ? activeIndex : index;
            const active = tokenIndex === activeIndex;
            const lit = style.mode === "karaoke" ? tokenIndex <= activeIndex : active;
            const accent = style.mode !== "box" && lit;
            const shadows = [outline !== "none" && outline, style.glow && active && glow].filter(Boolean).join(", ");
            return (
              <span key={`${token.fromMs}-${index}`} style={{
                display: "inline-block", whiteSpace: "pre",
                color: accent ? style.accentColor : style.textColor,
                textShadow: shadows || "none",
                ...(style.mode === "box" && { padding: "2px 12px", borderRadius: 14, backgroundColor: active ? style.accentColor : "transparent" }),
              }}>
                {text(token.text)}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}
