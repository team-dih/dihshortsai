import type { TikTokPage } from "@remotion/captions";
import { Audio, Video } from "@remotion/media";
import { ArrowBigDown, ArrowBigUp, BadgeCheck, MessageCircle } from "lucide-react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";

import type { CaptionStyle } from "@/lib/captions";
import { awardSymbols, cardThemes, usernameInitial, type RedditCardStyle, type RedditPost } from "@/lib/reddit-story";
import { CaptionsLayer } from "./captions-composition";

export type RedditReelProps = {
  /** Null hides the post card (Story template). */
  post: RedditPost | null;
  card: RedditCardStyle;
  /** The frame the card leaves on, unless it stays for the whole video. */
  postEndFrame: number;
  background: { src: string; width: number; height: number; left: number; top: number } | null;
  clips: { from: number; frames: number; assetId: string }[];
  voices: Record<string, string>;
  captions: { pages: TikTokPage[]; style: CaptionStyle } | null;
  music: { src: string; volume: number } | null;
};

const fontFamily = '"Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif';
const exitFrames = 8;

/** Top and bottom margins keep the card clear of the Shorts/Reels/TikTok overlays. */
const placement = {
  top: { justifyContent: "flex-start", paddingTop: 290 },
  center: { justifyContent: "center" },
  bottom: { justifyContent: "flex-end", paddingBottom: 560 },
} as const;

export function PostCard({ post, card }: { post: RedditPost; card: RedditCardStyle }) {
  const colors = cardThemes[card.theme];
  const awards = awardSymbols(post.awards);
  const meta = [post.community.trim(), post.posted.trim()].filter(Boolean).join(" · ");
  const username = post.username.trim() || "anonymous";
  return (
    <div style={{
      width: `${card.width}%`, boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 30,
      padding: "46px 50px 40px", borderRadius: card.radius, backgroundColor: colors.background, color: colors.text,
      fontFamily, boxShadow: "0 24px 60px rgba(0, 0, 0, 0.35)", textAlign: "left",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, minWidth: 0 }}>
        <div style={{
          flexShrink: 0, width: 124, height: 124, borderRadius: 62, overflow: "hidden", backgroundColor: "#ff4500",
          display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 62, fontWeight: 700,
        }}>
          {post.avatar ? <Img src={post.avatar} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : usernameInitial(username)}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 46, fontWeight: 700, lineHeight: 1.15 }}>
            <span style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{username}</span>
            {post.verified && <BadgeCheck aria-hidden size={46} fill="#1d9bf0" color={colors.background} strokeWidth={2.2} style={{ flexShrink: 0 }} />}
          </div>
          {meta && <div style={{ fontSize: 34, lineHeight: 1.2, color: colors.muted, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{meta}</div>}
          {awards.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 40, lineHeight: 1.1 }}>
            {awards.map((award, index) => <span key={index}>{award}</span>)}
          </div>}
        </div>
      </div>
      <div style={{ fontSize: card.titleSize, fontWeight: card.titleWeight, lineHeight: 1.22, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
        {post.title.trim() || "Your post title"}
      </div>
      {card.showStats && <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24,
        color: colors.muted, fontSize: 42, fontWeight: 600, lineHeight: 1,
      }}>
        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ArrowBigUp aria-hidden size={60} strokeWidth={1.7} />{post.upvotes.trim() || "Vote"}<ArrowBigDown aria-hidden size={60} strokeWidth={1.7} />
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <MessageCircle aria-hidden size={52} strokeWidth={1.9} />{post.comments.trim() || "0"}
        </span>
      </div>}
    </div>
  );
}

function AnimatedPost({ post, card, postEndFrame }: Pick<RedditReelProps, "card" | "postEndFrame"> & { post: RedditPost }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!card.keepOnScreen && frame >= postEndFrame) return null;
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const leaving = card.keepOnScreen ? 1 : interpolate(frame, [postEndFrame - exitFrames, postEndFrame], [1, 0], clamp);
  let opacity = 1;
  let scale = 1;
  if (card.animation === "pop") {
    const entering = spring({ frame, fps, config: { damping: 14, stiffness: 170, mass: 0.7 }, durationInFrames: 16 });
    opacity = Math.min(1, entering * 2) * leaving;
    scale = (0.6 + 0.4 * entering) * (0.88 + 0.12 * leaving);
  } else if (card.animation === "fade") {
    opacity = interpolate(frame, [0, 10], [0, 1], clamp) * leaving;
  }
  return (
    <AbsoluteFill style={{ alignItems: "center", ...placement[card.alignment] }}>
      <div style={{ display: "flex", justifyContent: "center", width: "100%", opacity, transform: `scale(${scale})` }}>
        <PostCard post={post} card={card} />
      </div>
    </AbsoluteFill>
  );
}

export function RedditComposition({ post, card, postEndFrame, background, clips, voices, captions, music }: RedditReelProps) {
  return (
    <AbsoluteFill style={{ backgroundColor: "#14171c" }}>
      {background && <Video src={background.src} muted loop objectFit="fill" style={{
        position: "absolute", width: background.width, height: background.height, left: background.left, top: background.top,
      }} />}
      {post && <AnimatedPost post={post} card={card} postEndFrame={postEndFrame} />}
      {captions && <CaptionsLayer pages={captions.pages} style={captions.style} />}
      {music && music.volume > 0 && <Audio src={music.src} volume={music.volume} loop />}
      {clips.map(clip => voices[clip.assetId] && (
        <Sequence key={`${clip.from}-${clip.assetId}`} from={clip.from} durationInFrames={clip.frames} layout="none">
          <Audio src={voices[clip.assetId]} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
