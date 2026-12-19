"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Check, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Template, TemplatePreview, TemplateStatus } from "@/lib/template-catalog";
import { cn } from "@/lib/utils";

/**
 * A 9:16 screen for a template: its MP4 when `template.video` is set, otherwise an
 * animated mockup. Sizes use container units (cqw), so it scales with its frame.
 */
export function TemplateScreen({ template, className }: { template: Template; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "120px" });

  return (
    <div
      ref={ref}
      className={cn("@container relative isolate aspect-9/16 w-full overflow-hidden bg-[#0b0b0d] text-white", className)}
    >
      {template.video ? (
        <LoopingVideo src={template.video} poster={template.poster} label={`${template.name} example`} playing={inView} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 select-none">
          <Placeholder preview={template.preview} active={inView} />
        </div>
      )}
    </div>
  );
}

export function PhoneFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative rounded-[1.9rem] bg-card p-1.5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.55)] ring-1 ring-foreground/10",
        className,
      )}
    >
      <div className="overflow-hidden rounded-[1.5rem]">{children}</div>
    </div>
  );
}

export function StatusBadge({ status, className }: { status: TemplateStatus; className?: string }) {
  const available = status === "available";
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full border-foreground/10 bg-foreground/5 px-2 text-xs dark:bg-foreground/5",
        available ? "text-foreground/85" : "text-muted-foreground",
        className,
      )}
    >
      {available && <Check aria-hidden className="size-3" />}
      {available ? "Available" : "Coming soon"}
    </Badge>
  );
}

function LoopingVideo({ src, poster, label, playing }: { src: string; poster?: string; label: string; playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing && !reduceMotion) video.play().catch(() => {});
    else video.pause();
  }, [playing, reduceMotion]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      aria-label={label}
      muted
      loop
      playsInline
      // Nothing is fetched until the video scrolls near the viewport and play() is called.
      preload="none"
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/** Steps through 0..steps-1 while active. With reduced motion it rests on the last (complete) step. */
function useLoopStep(steps: number, interval: number, active: boolean) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!active || reduceMotion) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % steps), interval);
    return () => window.clearInterval(id);
  }, [steps, interval, active, reduceMotion]);

  return reduceMotion ? steps - 1 : step;
}

function Placeholder({ preview, active }: { preview: TemplatePreview; active: boolean }) {
  switch (preview.kind) {
    case "chat":
      return <ChatPreview preview={preview} active={active} />;
    case "versus":
      return <VersusPreview preview={preview} active={active} />;
    case "quiz":
      return <QuizPreview preview={preview} active={active} />;
    case "story":
      return <StoryPreview preview={preview} active={active} />;
    case "captions":
      return <CaptionsPreview preview={preview} active={active} />;
    case "clipper":
      return <ClipperPreview active={active} />;
    case "ranking":
      return <RankingPreview preview={preview} active={active} />;
  }
}

const captionText =
  "text-center font-black uppercase leading-[0.95] tracking-tight [-webkit-text-stroke:0.9cqw_#000] [paint-order:stroke_fill]";

function CaptionLine({ words, active, className }: { words: string[]; active: boolean; className?: string }) {
  const step = useLoopStep(words.length, 420, active);
  const start = Math.floor(step / 3) * 3;

  return (
    <div className={cn("flex flex-wrap justify-center gap-x-[2.4cqw] text-[9cqw]", captionText, className)}>
      {words.slice(start, start + 3).map((word, i) => (
        <span
          key={start + i}
          className={cn(
            "inline-block transition-transform duration-150",
            start + i === step ? "scale-110 text-[#ffd24a]" : "text-white",
          )}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

const sky = [
  { x: 6, y: 12, w: 14, h: 5 },
  { x: 34, y: 26, w: 10, h: 4 },
  { x: 58, y: 8, w: 16, h: 6 },
  { x: 82, y: 22, w: 9, h: 4 },
];
const platforms = [
  { x: 4, y: 58, w: 16, h: 5 },
  { x: 30, y: 50, w: 11, h: 5 },
  { x: 52, y: 60, w: 18, h: 5 },
  { x: 78, y: 46, w: 12, h: 5 },
];

/** Generic blocky "gameplay" scenery that scrolls sideways. */
function Gameplay({ className }: { className?: string }) {
  const half = (items: typeof sky, cls: string) =>
    [0, 50].map((offset) =>
      items.map((b, i) => (
        <span
          key={`${offset}-${i}`}
          className={cn("absolute rounded-[1cqw]", cls)}
          style={{ left: `${offset + b.x / 2}%`, top: `${b.y}%`, width: `${b.w}cqw`, height: `${b.h}cqw` }}
        />
      )),
    );

  return (
    <div className={cn("absolute inset-0 overflow-hidden bg-linear-to-b from-[#2f5fbf] via-[#6f9ee6] to-[#bcd4f6]", className)}>
      <div className="absolute inset-y-0 left-0 w-[200%] animate-marquee [--marquee-duration:22s] motion-reduce:animate-none">
        {half(sky, "bg-white/60")}
      </div>
      <div className="absolute inset-y-0 left-0 w-[200%] animate-marquee [--marquee-duration:9s] motion-reduce:animate-none">
        {half(platforms, "bg-[#7a5a3a] shadow-[inset_0_1.2cqw_0_#5cae49]")}
      </div>
      <div className="absolute bottom-0 left-0 h-[30%] w-[200%] animate-marquee bg-[conic-gradient(#4f9a3e_25%,#5cae49_0_50%,#4f9a3e_0_75%,#5cae49_0)] bg-size-[10cqw_10cqw] [--marquee-duration:3s] motion-reduce:animate-none" />
      <motion.span
        className="absolute bottom-[30%] left-[28%] size-[9cqw] rounded-[1.6cqw] bg-[#ffd24a] shadow-[inset_0_-1.2cqw_0_rgb(0_0_0/0.2)]"
        animate={{ y: ["0%", "-140%", "0%"] }}
        transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

function ChatPreview({ preview, active }: { preview: Extract<TemplatePreview, { kind: "chat" }>; active: boolean }) {
  const count = preview.messages.length;
  const step = useLoopStep(count + 3, 1100, active);
  const shown = Math.min(step, count);
  const typing = step < count && preview.messages[step].from === "them";

  return (
    <div className="absolute inset-0 flex flex-col bg-black px-[5cqw] pt-[9cqw] pb-[7cqw]">
      <div className="flex flex-col items-center gap-[1.5cqw] border-b border-white/10 pb-[4cqw]">
        <div className="grid size-[13cqw] place-items-center rounded-full bg-linear-to-b from-[#a3abbb] to-[#6b7385] text-[6cqw] font-medium">
          {preview.contact[0]}
        </div>
        <span className="text-[3.6cqw] text-white/75">{preview.contact}</span>
      </div>
      <div className="mt-auto flex flex-col gap-[2cqw]">
        <AnimatePresence initial={false}>
          {preview.messages.slice(0, shown).map((message, i) => (
            <motion.div
              key={i}
              layout
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className={cn(
                "max-w-[76%] rounded-[4.5cqw] px-[3.6cqw] py-[2.2cqw] text-[4.2cqw] leading-snug",
                message.from === "me" ? "self-end origin-bottom-right bg-[#3884ff]" : "self-start origin-bottom-left bg-[#26262a]",
              )}
            >
              {message.text}
            </motion.div>
          ))}
          {typing && (
            <motion.div
              key="typing"
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex gap-[1.2cqw] self-start rounded-[4.5cqw] bg-[#26262a] px-[3.6cqw] py-[3cqw]"
            >
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  className="size-[1.8cqw] rounded-full bg-white/60"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function VersusPreview({ preview, active }: { preview: Extract<TemplatePreview, { kind: "versus" }>; active: boolean }) {
  const step = useLoopStep(5, 1200, active);
  const revealed = step >= 3;
  const split = [63, 37];
  const sideBySide = preview.layout === "side-by-side";

  return (
    <div className={cn("absolute inset-0 grid", sideBySide ? "grid-cols-2" : "grid-rows-2")}>
      {preview.options.map((option, i) => (
        <div
          key={option}
          className={cn(
            "relative flex flex-col items-center justify-center gap-[3cqw] p-[6cqw] text-center",
            i === 0 ? "bg-linear-to-b from-[#3a7bf0] to-[#2557c4]" : "bg-linear-to-b from-[#e2556b] to-[#b8364c]",
          )}
        >
          <span className={cn("font-semibold leading-tight", sideBySide ? "text-[5.4cqw]" : "text-[6.4cqw]")}>{option}</span>
          <motion.span
            initial={false}
            animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 8, scale: revealed ? 1 : 0.9 }}
            className="text-[10cqw] font-black tracking-tight"
          >
            {split[i]}%
          </motion.span>
        </div>
      ))}
      <div className="absolute left-1/2 top-1/2 grid size-[15cqw] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[4.6cqw] font-black text-black shadow-[0_6px_20px_rgb(0_0_0/0.35)]">
        OR
      </div>
      <div className="absolute inset-x-0 top-[7cqw] text-center text-[4.6cqw] font-semibold drop-shadow">{preview.prompt}</div>
      <div className="absolute inset-x-[10cqw] bottom-[6cqw] h-[1.4cqw] overflow-hidden rounded-full bg-black/25">
        <motion.div
          className="h-full origin-left rounded-full bg-white"
          initial={false}
          animate={{ scaleX: revealed ? 0 : 1 - step / 3 }}
          transition={{ duration: revealed ? 0.2 : 1.2, ease: "linear" }}
        />
      </div>
    </div>
  );
}

function QuizPreview({ preview, active }: { preview: Extract<TemplatePreview, { kind: "quiz" }>; active: boolean }) {
  const step = useLoopStep(5, 1200, active);
  const revealed = step >= 3;
  const multipleChoice = preview.options.length > 1;

  return (
    <div className="absolute inset-0 flex flex-col bg-[radial-gradient(120%_80%_at_50%_0%,#24324f_0%,#0d1118_70%)] px-[6cqw] pt-[12cqw] pb-[8cqw]">
      {multipleChoice && <span className="text-[3.2cqw] tracking-[0.2em] text-white/50 uppercase">Question 3 / 10</span>}
      <p className="mt-[2.5cqw] text-[6.2cqw] font-semibold leading-tight">{preview.prompt}</p>

      {preview.big && (
        <motion.div
          className="my-auto text-center text-[20cqw] leading-none"
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          {preview.big}
        </motion.div>
      )}

      {multipleChoice ? (
        <div className="mt-auto flex flex-col gap-[2.4cqw]">
          {preview.options.map((option, i) => {
            const correct = revealed && i === preview.answer;
            return (
              <div
                key={option}
                className={cn(
                  "flex items-center gap-[3cqw] rounded-[3cqw] px-[4cqw] py-[3cqw] text-[4.6cqw] font-medium ring-1 transition-all duration-300",
                  correct
                    ? "bg-emerald-500 ring-emerald-300"
                    : revealed
                      ? "bg-white/5 opacity-40 ring-white/10"
                      : "bg-white/8 ring-white/15",
                )}
              >
                <span className="text-white/55">{String.fromCharCode(65 + i)}</span>
                {option}
              </div>
            );
          })}
        </div>
      ) : (
        preview.options[0] && <p className="mb-[6cqw] text-center text-[6cqw] font-semibold leading-tight">{preview.options[0]}</p>
      )}

      <div className="mt-[5cqw] h-[1.4cqw] overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full origin-left rounded-full bg-[#3884ff]"
          initial={false}
          animate={{ scaleX: revealed ? 0 : 1 - step / 3 }}
          transition={{ duration: revealed ? 0.2 : 1.2, ease: "linear" }}
        />
      </div>
    </div>
  );
}

function StoryPreview({ preview, active }: { preview: Extract<TemplatePreview, { kind: "story" }>; active: boolean }) {
  const words = preview.caption.split(" ");

  if (preview.layout === "split") {
    return (
      <div className="absolute inset-0 grid grid-rows-2">
        <div className="relative grid place-items-center bg-linear-to-br from-[#2a2f3d] to-[#14161d]">
          <span className="grid size-[14cqw] place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
            <Play className="size-[6cqw] fill-white" />
          </span>
          <span className="absolute bottom-[4cqw] left-[5cqw] text-[3.4cqw] text-white/60">{preview.title}</span>
        </div>
        <div className="relative">
          <Gameplay />
          <span className="absolute bottom-[4cqw] left-[5cqw] text-[3.4cqw] text-black/60">{preview.caption}</span>
        </div>
        <div className="absolute inset-x-0 top-1/2 h-[0.6cqw] -translate-y-1/2 bg-black/60" />
      </div>
    );
  }

  return (
    <div className="absolute inset-0">
      <Gameplay />
      {preview.layout === "post" && (
        <div className="absolute inset-x-[6cqw] top-[16cqw] rounded-[3.5cqw] bg-white p-[4.5cqw] text-black shadow-[0_10px_30px_rgb(0_0_0/0.3)]">
          <div className="flex items-center gap-[2cqw]">
            <span className="size-[7cqw] rounded-full bg-[#ff6a3d]" />
            <span className="text-[3.2cqw] text-black/55">{preview.meta}</span>
          </div>
          <p className="mt-[2.5cqw] text-[5.2cqw] font-semibold leading-snug">{preview.title}</p>
          <div className="mt-[3cqw] flex gap-[4cqw] text-[3.2cqw] text-black/45">
            <span>▲ 2.4k</span>
            <span>312 comments</span>
          </div>
        </div>
      )}
      <CaptionLine words={words} active={active} className="absolute inset-x-[6cqw] top-[58%]" />
    </div>
  );
}

const slides = [
  "bg-[radial-gradient(90%_70%_at_30%_30%,#f6c177_0%,#d1495b_55%,#3d1f4a_100%)]",
  "bg-[radial-gradient(90%_70%_at_70%_25%,#9be7ff_0%,#2a7fd4_50%,#0f2a4a_100%)]",
  "bg-[radial-gradient(90%_70%_at_50%_80%,#c6f6a8_0%,#3f9b6a_50%,#12302a_100%)]",
];

function CaptionsPreview({ preview, active }: { preview: Extract<TemplatePreview, { kind: "captions" }>; active: boolean }) {
  const slide = useLoopStep(slides.length, 2400, active && Boolean(preview.slides));

  return (
    <div className="absolute inset-0">
      {preview.slides ? (
        <AnimatePresence initial={false}>
          <motion.div
            key={slide}
            className={cn("absolute inset-0", slides[slide])}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1.02 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 0.6 }, scale: { duration: 3, ease: "linear" } }}
          />
        </AnimatePresence>
      ) : (
        <div className="absolute inset-0 bg-linear-to-b from-[#2b2e38] to-[#121318]">
          <span className="absolute left-1/2 top-[24%] size-[30cqw] -translate-x-1/2 rounded-full bg-white/12" />
          <span className="absolute -bottom-[10%] left-1/2 h-[45%] w-[78cqw] -translate-x-1/2 rounded-t-full bg-white/10" />
        </div>
      )}
      <CaptionLine words={preview.words} active={active} className="absolute inset-x-[6cqw] top-[62%]" />
    </div>
  );
}

const bars = Array.from({ length: 36 }, (_, i) => 25 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 75));
const clips = [
  { from: 4, to: 9, length: "0:34" },
  { from: 15, to: 20, length: "0:41" },
  { from: 27, to: 32, length: "0:28" },
];

function ClipperPreview({ active }: { active: boolean }) {
  const step = useLoopStep(5, 1100, active);
  const found = Math.min(step, clips.length);

  return (
    <div className="absolute inset-0 flex flex-col bg-[#0d0f14] px-[6cqw] pt-[11cqw] pb-[8cqw]">
      <span className="text-[3.2cqw] text-white/50">Source video · 42:18</span>
      <div className="mt-[2.5cqw] grid aspect-video place-items-center rounded-[2.5cqw] bg-linear-to-br from-[#2a3550] to-[#141925]">
        <Play className="size-[7cqw] fill-white/80 text-white/80" />
      </div>

      <div className="relative mt-[5cqw] flex h-[13cqw] items-center gap-[0.8cqw]">
        {bars.map((height, i) => {
          const inClip = clips.slice(0, found).some((c) => i >= c.from && i <= c.to);
          return (
            <span
              key={i}
              className={cn("flex-1 rounded-full transition-colors duration-300", inClip ? "bg-[#3884ff]" : "bg-white/20")}
              style={{ height: `${height}%` }}
            />
          );
        })}
      </div>

      <div className="mt-auto grid grid-cols-3 gap-[2.5cqw]">
        {clips.map((clip, i) => (
          <motion.div
            key={clip.length}
            initial={false}
            animate={{ opacity: i < found ? 1 : 0.15, scale: i < found ? 1 : 0.94 }}
            className="relative aspect-9/16 overflow-hidden rounded-[2cqw] bg-linear-to-b from-[#3a4766] to-[#1a2030] ring-1 ring-white/10"
          >
            <span className="absolute bottom-[2cqw] left-[2cqw] rounded-[1cqw] bg-black/60 px-[1.4cqw] text-[2.8cqw]">{clip.length}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const rankColors = ["#ffd23f", "#d9dde3", "#e0904a"];

/** A countdown: the list fills in from the last spot to #1, with a black flash between clips. */
function RankingPreview({ preview, active }: { preview: Extract<TemplatePreview, { kind: "ranking" }>; active: boolean }) {
  const count = preview.items.length;
  const step = useLoopStep(count + 1, 1300, active);
  const revealedFrom = count - Math.min(step, count);

  return (
    <div className="absolute inset-0 bg-[#0b0b0d]">
      <AnimatePresence initial={false}>
        <motion.div
          key={step}
          className="absolute inset-x-[4cqw] top-[52%] bottom-[5%] rounded-[3cqw] bg-linear-to-br from-[#3a4766] to-[#141925]"
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        />
      </AnimatePresence>
      <div className="absolute inset-x-[6cqw] top-[8cqw] grid justify-items-center">
        <span className="rounded-[1.6cqw] bg-white px-[2.4cqw] py-[0.6cqw] text-center text-[6cqw] font-black uppercase leading-tight text-black">
          {preview.title}
        </span>
      </div>
      <ol className="absolute inset-x-[7cqw] top-[24%] grid gap-[1.6cqw] text-[6cqw] font-black uppercase leading-none [text-shadow:0_0_0.8cqw_#000]">
        {preview.items.map((item, index) => (
          <li key={item} className="flex gap-[2cqw]">
            <span style={{ color: rankColors[index] ?? "#fff" }}>{index + 1}.</span>
            <motion.span initial={false} animate={{ opacity: index >= revealedFrom ? 1 : 0, scale: index >= revealedFrom ? 1 : 0.6 }}
              className="origin-left truncate text-white">
              {item}{index === 0 ? " 👑" : ""}
            </motion.span>
          </li>
        ))}
      </ol>
    </div>
  );
}
