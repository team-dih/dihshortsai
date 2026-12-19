import { Audio, Video } from "@remotion/media";
import type { CSSProperties } from "react";
import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";

import { textOutline } from "@/lib/text-outline";
import { medals, podium, type TopListLayout, type TopListStyle } from "@/lib/top-list";

export type TopListReelEntry = {
  rank: number;
  label: string;
  from: number;
  frames: number;
  video: { src: string; width: number; height: number; trimBefore: number; trimAfter: number; loop: boolean } | null;
  /** Volume of the clip's own sound, 0–1. */
  volume: number;
};

export type TopListReelProps = {
  title: string;
  style: TopListStyle;
  font: { family: string; weight: number };
  layout: TopListLayout;
  blur: number;
  count: number;
  entries: TopListReelEntry[];
  transitions: { from: number; frames: number; rank: number }[];
  /** Shake the frame as each clip lands after a bass boost. */
  shake: boolean;
  gameplay: { src: string; width: number; height: number } | null;
  voices: { from: number; frames: number; src: string }[];
  bass: { src: string; volume: number } | null;
  music: { src: string; volume: number } | null;
};

const width = 1080;
const height = 1920;
const safeTop = 120;
/** Where the clip window sits in the blurred layout. */
const windowBox = { left: 40, top: 900, width: 1000, height: 880 };
/** Lowest point the title and list may reach, per layout. */
const textBottom: Record<TopListLayout, number> = { full: 1420, blur: windowBox.top - 30, split: 935 };
/** Centre of the area the clips play in, where the transition number lands. */
const stageCentre: Record<TopListLayout, number> = { full: 960, blur: windowBox.top + windowBox.height / 2, split: 480 };

type Box = { left: number; top: number; width: number; height: number };

function fit(media: { width: number; height: number }, box: Box, mode: "cover" | "contain"): Box {
  const scale = (mode === "cover" ? Math.max : Math.min)(box.width / media.width, box.height / media.height);
  const w = media.width * scale;
  const h = media.height * scale;
  return { width: w, height: h, left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2 };
}

let canvas: HTMLCanvasElement | undefined;
function textWidth(text: string, font: string) {
  canvas ??= document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  context.font = font;
  return context.measureText(text).width;
}

/** Breaks the title into lines that fit, keeping the user's own line breaks. */
function wrapLines(text: string, font: string, maxWidth: number) {
  return text.split("\n").flatMap(paragraph => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && textWidth(next, font) > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  });
}

const pop = (frame: number, fps: number) => spring({ frame, fps, config: { damping: 11, stiffness: 210, mass: 0.6 }, durationInFrames: 12 });

function Clip({ entry, layout, blur, shake, voices }: Pick<TopListReelProps, "layout" | "blur" | "shake" | "voices"> & { entry: TopListReelEntry }) {
  const frame = useCurrentFrame();
  const video = entry.video;
  // The narrator talks over the clip: its own sound drops while a voice plays.
  const volume = (local: number) => {
    const at = entry.from + local;
    return voices.some(voice => at >= voice.from && at < voice.from + voice.frames) ? entry.volume * 0.25 : entry.volume;
  };
  const landing = shake ? Math.max(0, 1 - frame / 12) : 0;
  const motion: CSSProperties = landing ? {
    transform: `translate(${Math.sin(frame * 2.9) * 22 * landing}px, ${Math.cos(frame * 3.7) * 16 * landing}px) scale(${1 + 0.07 * landing})`,
  } : {};
  const stage: Box = layout === "split" ? { left: 0, top: 0, width, height: height / 2 } : layout === "blur" ? windowBox : { left: 0, top: 0, width, height };

  if (!video) {
    return <AbsoluteFill style={motion}>
      <div style={{
        position: "absolute", ...stage, display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(160deg, #2a2f3d, #121419)", borderRadius: layout === "blur" ? 36 : 0,
        color: "rgba(255,255,255,0.55)", fontFamily: "Arial, sans-serif", fontSize: 44, fontWeight: 700,
      }}>Clip #{entry.rank}</div>
    </AbsoluteFill>;
  }

  const trim = { trimBefore: video.trimBefore, trimAfter: video.trimAfter, loop: video.loop };
  if (layout === "blur") {
    const backdrop = fit(video, { left: 0, top: 0, width, height }, "cover");
    const inner = fit(video, windowBox, "contain");
    return <AbsoluteFill style={motion}>
      <Video src={video.src} {...trim} muted objectFit="fill" style={{
        position: "absolute", ...backdrop, filter: `blur(${blur}px) brightness(0.7)`, transform: "scale(1.12)",
      }} />
      <div style={{
        position: "absolute", ...inner, borderRadius: 36, overflow: "hidden",
        boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
      }}>
        <Video src={video.src} {...trim} volume={volume} objectFit="fill" style={{ width: inner.width, height: inner.height }} />
      </div>
    </AbsoluteFill>;
  }
  const rect = fit(video, stage, "cover");
  return <AbsoluteFill style={motion}>
    <div style={{ position: "absolute", ...stage, overflow: "hidden" }}>
      <Video src={video.src} {...trim} volume={volume} objectFit="fill" style={{
        position: "absolute", width: rect.width, height: rect.height, left: rect.left - stage.left, top: rect.top - stage.top,
      }} />
    </div>
  </AbsoluteFill>;
}

function Title({ title, style, font }: Pick<TopListReelProps, "title" | "style" | "font">) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const text = style.uppercase ? title.toLocaleUpperCase() : title;
  const css = `${font.weight} ${style.titleSize}px ${font.family}`;
  const padX = style.titleBox ? style.titleSize * 0.32 : 0;
  const lines = wrapLines(text, css, 980 - padX * 2);
  const outline = textOutline(style.outlineWidth, style.outlineColor);
  const scale = 0.7 + 0.3 * pop(frame, fps);
  return <div style={{
    display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${scale})`,
    fontFamily: font.family, fontWeight: font.weight, fontSize: style.titleSize, lineHeight: 1.14, textAlign: "center",
  }}>
    {lines.map((line, index) => <div key={index} style={style.titleBox ? {
      backgroundColor: style.titleBoxColor, color: style.titleBoxTextColor, whiteSpace: "pre",
      padding: `${style.titleSize * 0.06}px ${padX}px`, borderRadius: style.titleSize * 0.24,
    } : { color: style.titleColor, textShadow: outline, whiteSpace: "pre" }}>{line}</div>)}
  </div>;
}

/** Height the title takes, matching Title's layout. */
function titleHeight(title: string, style: TopListStyle, font: TopListReelProps["font"]) {
  if (!title.trim()) return 0;
  const text = style.uppercase ? title.toLocaleUpperCase() : title;
  const padX = style.titleBox ? style.titleSize * 0.32 : 0;
  const lines = wrapLines(text, `${font.weight} ${style.titleSize}px ${font.family}`, 980 - padX * 2).length;
  return lines * style.titleSize * (1.14 + (style.titleBox ? 0.12 : 0));
}

function RankList({ entries, count, style, font, top, layout }: Pick<TopListReelProps, "entries" | "count" | "style" | "font" | "layout"> & { top: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rowHeight = 1.24;
  const available = textBottom[layout] - top;
  const size = Math.max(28, Math.min(style.labelSize, available / (count * rowHeight)));
  const outline = textOutline(Math.min(style.outlineWidth, size / 9), style.outlineColor);
  const current = entries.findLast(entry => entry.from <= frame);
  const maxWidth = width - 120;
  const numberWidth = size * (style.numbers === "medals" ? 1.25 : 1.15);

  return <div style={{ display: "flex", flexDirection: "column", fontFamily: font.family, fontWeight: font.weight, lineHeight: rowHeight }}>
    {Array.from({ length: count }, (_, index) => {
      const rank = index + 1;
      const entry = entries.find(item => item.rank === rank);
      const revealed = !!entry && frame >= entry.from;
      const hidden = !revealed && !style.showUpcoming;
      const raw = revealed ? (entry.label.trim() || "???") + (rank === 1 && style.crown ? " 👑" : "") : "";
      const label = style.uppercase ? raw.toLocaleUpperCase() : raw;
      // Long labels shrink to fit on one line.
      const labelSize = label ? Math.max(size * 0.55, Math.min(size, size * (maxWidth - numberWidth) / Math.max(1, textWidth(label, `${font.weight} ${size}px ${font.family}`)))) : size;
      const entering = revealed && current?.rank === rank ? pop(frame - entry.from, fps) : 1;
      const medal = style.numbers === "medals" && rank <= 3;
      const numberColor = style.podiumColors && rank <= 3 ? podium[rank - 1] : style.numberColor;
      // The MP4 renderer ignores visibility, so hidden rows paint nothing but keep their space.
      const ink = (color: string): CSSProperties => hidden ? { color: "transparent", textShadow: "none" } : { color, textShadow: outline };
      return <div key={rank} style={{ display: "flex", alignItems: "center", height: size * rowHeight, fontSize: size, whiteSpace: "pre" }}>
        <span style={{ width: numberWidth, flexShrink: 0, ...ink(numberColor), ...(medal && !hidden && { textShadow: "none" }) }}>
          {medal ? medals[rank - 1] : `${rank}.`}
        </span>
        <span style={{
          fontSize: labelSize, color: style.labelColor, textShadow: outline,
          transform: `scale(${0.4 + 0.6 * entering})`, transformOrigin: "left center", opacity: Math.min(1, entering * 1.6),
        }}>{label}</span>
      </div>;
    })}
  </div>;
}

function TransitionCard({ rank, layout, style, font }: { rank: number } & Pick<TopListReelProps, "layout" | "style" | "font">) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const value = pop(frame, fps);
  const color = style.podiumColors && rank <= 3 ? podium[rank - 1] : style.numberColor;
  return <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <div style={{
      position: "absolute", left: 0, right: 0, top: stageCentre[layout] - 230, height: 460,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontFamily: font.family, fontWeight: font.weight, fontSize: 380, lineHeight: 1, color,
      textShadow: textOutline(14, style.outlineColor), transform: `scale(${0.3 + 0.7 * value}) rotate(${(1 - value) * -12}deg)`,
    }}>#{rank}</div>
  </AbsoluteFill>;
}

export function TopListComposition(props: TopListReelProps) {
  const { title, style, font, layout, blur, count, entries, transitions, shake, gameplay, voices, bass, music } = props;
  const { fps } = useVideoConfig();
  const listTop = safeTop + titleHeight(title, style, font) + (title.trim() ? 36 : 0);
  const bottom = gameplay && fit(gameplay, { left: 0, top: height / 2, width, height: height / 2 }, "cover");
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {entries.map(entry => <Sequence key={entry.rank} from={entry.from} durationInFrames={entry.frames} premountFor={fps}>
        <Clip entry={entry} layout={layout} blur={blur} shake={shake && entry.from > 0} voices={voices} />
      </Sequence>)}
      {layout === "split" && <div style={{ position: "absolute", left: 0, top: height / 2, width, height: height / 2, overflow: "hidden", backgroundColor: "#14171c" }}>
        {gameplay && bottom && <Video src={gameplay.src} muted loop objectFit="fill" style={{
          position: "absolute", width: bottom.width, height: bottom.height, left: bottom.left, top: bottom.top - height / 2,
        }} />}
      </div>}
      {transitions.map(transition => <Sequence key={transition.from} from={transition.from} durationInFrames={transition.frames}>
        <TransitionCard rank={transition.rank} layout={layout} style={style} font={font} />
        {bass && <Audio src={bass.src} volume={bass.volume} />}
      </Sequence>)}
      <AbsoluteFill style={{ padding: `${safeTop}px 60px 0` }}>
        {title.trim() && <Title title={title} style={style} font={font} />}
        <div style={{ position: "absolute", left: 60, right: 60, top: listTop }}>
          <RankList entries={entries} count={count} style={style} font={font} top={listTop} layout={layout} />
        </div>
      </AbsoluteFill>
      {music && music.volume > 0 && <Audio src={music.src} volume={music.volume} loop />}
      {voices.map(voice => <Sequence key={`${voice.from}-${voice.src}`} from={voice.from} durationInFrames={voice.frames} layout="none">
        <Audio src={voice.src} />
      </Sequence>)}
    </AbsoluteFill>
  );
}
