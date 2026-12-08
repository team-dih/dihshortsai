import type { CSSProperties } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, Sequence, useCurrentFrame } from "remotion";
import { choiceFonts, defaultChoiceAppearance, type buildChoiceTimeline, type ChoiceSettings } from "@/lib/choice-reel";
import { textOutline } from "@/lib/text-outline";
import type { ChoiceRound } from "@/types/fake_text";

type ChoiceTimeline = ReturnType<typeof buildChoiceTimeline>;

/**
 * Hidden-but-measured text. The MP4 renderer ignores `visibility`, so a layer that only
 * reserves space must also paint nothing: transparent fill, no outline.
 */
const reserveOnly: CSSProperties = { visibility: "hidden", color: "transparent", textShadow: "none" };
export type ChoiceReelProps = {
  rounds: ChoiceRound[];
  settings: ChoiceSettings;
  timeline: ChoiceTimeline;
  musicSrc?: string;
};

function RoundVisual({ round, images, appearance, reveal }: {
  round: ChoiceRound; images: Record<string, string>; appearance: typeof defaultChoiceAppearance; reveal: number;
}) {
  const showResult = useCurrentFrame() >= reveal;
  const badgeSize = 152;
  const captionInset = badgeSize / 2 + 30;
  // Keeps the old look: the stroke was centred on the glyph edge, so half of it showed.
  const lettering: CSSProperties = {
    gridArea: "1 / 1",
    lineHeight: 1.08,
    textShadow: textOutline(appearance.textBorderWidth / 2, appearance.borderColor),
  };
  const artwork: CSSProperties = {
    display: "grid", gridTemplate: "minmax(0, 1fr) / minmax(0, 1fr)", placeItems: "center",
    boxSizing: "border-box", minHeight: 0, overflow: "hidden", containerType: "size",
    width: `${appearance.imageBackground ? appearance.cardWidthPercent : appearance.imageWidthPercent}%`,
    height: appearance.imageBackground ? `${appearance.cardHeightPercent}%` : "100%",
    ...(appearance.imageBackground && {
      border: `${appearance.borderWidth}px solid ${appearance.borderColor}`, borderRadius: 36,
      boxShadow: "0 14px 24px #0005", background: "#ffffff38",
    }),
  };

  return <AbsoluteFill style={{
    display: "grid", gridTemplateRows: "repeat(2, minmax(0, 1fr))",
    fontFamily: choiceFonts[appearance.font], fontWeight: appearance.weight, textAlign: "center",
  }}>
    {round.choices.map((choice, index) => {
      const share = index ? 100 - round.percent : round.percent;
      const background = index ? appearance.bottomColor : appearance.topColor;
      return <div key={round.id + index} style={{
        background, display: "grid", gridTemplateColumns: "minmax(0, 1fr)",
        gridTemplateRows: index ? "auto minmax(0, 1fr)" : "minmax(0, 1fr) auto",
        gridTemplateAreas: index ? '"caption" "artwork"' : '"artwork" "caption"',
        paddingBlock: index ? `${captionInset}px 56px` : `56px ${captionInset}px`,
        rowGap: 24, boxSizing: "border-box", minHeight: 0,
      }}>
        <div style={{ gridArea: "artwork", display: "grid", minHeight: 0,
          gridTemplate: "minmax(0, 1fr) / minmax(0, 1fr)", placeItems: "center" }}>
          <div style={artwork}>
            {choice.imageId ? <Img src={images[choice.imageId]} style={{
              display: "block", width: "100%", height: "auto", maxHeight: "100%", objectFit: "contain",
            }} /> : <span style={{ fontSize: "min(240px, 70cqw, 70cqh)", lineHeight: 1 }}>{choice.symbol}</span>}
          </div>
        </div>
        <div style={{ gridArea: "caption", width: "86%", justifySelf: "center", display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)", alignItems: index ? "start" : "end" }}>
          <div style={{ ...lettering, overflowWrap: "anywhere",
            textTransform: "uppercase", color: appearance.textColor,
            fontSize: appearance.size * (choice.text.length > 28 ? 0.76 : 1), ...(showResult && reserveOnly) }}
            aria-hidden={showResult || undefined}>{choice.text}</div>
          <div style={{ ...lettering, fontSize: appearance.size * 1.52,
            color: share >= 50 ? appearance.winningColor : appearance.losingColor, ...(!showResult && reserveOnly) }}
            aria-hidden={!showResult || undefined}>{share}%</div>
        </div>
      </div>;
    })}
    <div style={{ position: "absolute", top: "50%", width: "100%", height: 8, background: appearance.borderColor, transform: "translateY(-50%)" }} />
    <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: badgeSize, height: badgeSize,
      borderRadius: "50%", background: appearance.borderColor, border: "5px solid white", boxSizing: "border-box",
      display: "grid", placeItems: "center", color: "white", fontSize: 66, lineHeight: 1 }}>OR</div>
  </AbsoluteFill>;
}

export function ChoiceComposition({ rounds, settings, timeline, musicSrc, images, voices }: ChoiceReelProps & {
  images: Record<string, string>; voices: Record<string, string>;
}) {
  const appearance = { ...defaultChoiceAppearance, ...settings.appearance };
  const musicVolume = (settings.musicVolume ?? 20) / 100;
  const effectsVolume = (settings.effectsVolume ?? 65) / 100;
  return <AbsoluteFill>
    {settings.music !== "off" && musicVolume > 0 && <Audio src={musicSrc ?? "/wyr/bgm.mp3"} volume={musicVolume} loop />}
    {rounds.map((round, index) => {
      const { from, reveal, narration, introFrames } = timeline.cues[index];
      return <Sequence key={round.id} from={from} durationInFrames={reveal + timeline.resultFrames}>
        <RoundVisual round={round} images={images} appearance={appearance} reveal={reveal} />
        {narration && <Sequence durationInFrames={introFrames} layout="none"><Audio src={voices[narration.assetId]} /></Sequence>}
        {effectsVolume > 0 && <>
          <Sequence from={introFrames} durationInFrames={timeline.thinkFrames} layout="none">
            <Audio src="/wyr/clock_tick.mp3" volume={effectsVolume} loop />
          </Sequence>
          <Sequence from={reveal} durationInFrames={timeline.resultFrames} layout="none">
            <Audio src="/wyr/check.mp3" volume={effectsVolume} />
          </Sequence>
        </>}
      </Sequence>;
    })}
  </AbsoluteFill>;
}
