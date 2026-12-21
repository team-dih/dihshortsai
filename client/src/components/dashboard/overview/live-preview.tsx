"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

export const springy = { type: "spring", stiffness: 380, damping: 30 } as const;

const subscribeNever = () => () => {};

const script = [
  { from: "them", text: "did you take my hoodie again" },
  { from: "me", text: "which hoodie 👀" },
  { from: "them", text: "the one in your story. rn." },
  { from: "me", text: "ok that's a lookalike" },
  { from: "them", text: "it has my NAME on it" },
  { from: "me", text: "…returning it now" },
] as const;

/**
 * A looping mini reel, the overview's one moving element: gameplay underneath and
 * iMessage bubbles arriving in time with a "voice". Pauses off screen, when `playing`
 * is off, and under reduced motion (where it shows the whole thread at rest).
 */
export function LivePreview({ playing, className }: { playing: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const inView = useInView(ref, { margin: "-20px" });
  const reduce = useReducedMotion();
  // The server cannot know the motion preference, so the reduced-motion state (whole thread
  // at rest) is only shown after hydration; until then both sides render the first bubble.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const still = Boolean(reduce) && hydrated;
  const [step, setCount] = useState(1);
  const count = still ? script.length : step;
  const [typing, setTyping] = useState(false);
  const running = inView && playing && !reduce;

  useEffect(() => {
    const node = video.current;
    if (!node) return;
    if (running) node.play().catch(() => {});
    else node.pause();
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const next = script[count];
    if (!next) {
      timers.push(setTimeout(() => setCount(1), 2600));
    } else if (next.from === "them") {
      timers.push(setTimeout(() => setTyping(true), 500));
      timers.push(setTimeout(() => { setTyping(false); setCount((c) => c + 1); }, 1500));
    } else {
      timers.push(setTimeout(() => setCount((c) => c + 1), 1300));
    }
    return () => timers.forEach(clearTimeout);
  }, [count, running]);

  const visible = script.slice(0, count).map((m, i) => ({ ...m, i })).slice(-4);
  const speaker = still ? undefined : typing ? "them" : script[count - 1]?.from;

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Example video: a text conversation playing over Minecraft parkour"
      className={cn("relative aspect-9/16 w-[13rem] overflow-hidden rounded-[22px] bg-black shadow-[0_24px_48px_-20px_#00000073] ring-[5px] ring-[#17171a] dark:ring-[#2c2c31]", className)}
    >
      <video
        ref={video}
        className="absolute inset-0 size-full object-cover"
        src="/backgrounds/bg1.mp4"
        poster="/backgrounds/bg1.mp4.webp"
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
      />

      <AnimatePresence>
        {speaker && (
          <motion.div
            key={speaker}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md"
          >
            <Waveform bars={5} active={running} className={cn("h-2.5 gap-[2px]", speaker === "me" ? "text-bubble-out" : "text-white/80")} />
            {speaker === "me" ? "You" : "Maya"}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-x-2.5 top-[17%] overflow-hidden rounded-2xl bg-white text-black shadow-xl">
        <div className="flex flex-col items-center gap-0.5 border-b border-black/5 bg-[#f6f6f8] py-2">
          <span className="grid size-6 place-items-center rounded-full bg-[#8e8e93] text-[10px] font-semibold text-white">M</span>
          <span className="text-[9px] font-medium">Maya</span>
        </div>
        <div className="flex h-[9.5rem] flex-col justify-end gap-1 overflow-hidden px-2 py-2">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((m) => (
              <motion.div
                key={m.i}
                layout
                initial={{ opacity: 0, scale: 0.6, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={springy}
                style={{ originX: m.from === "me" ? 1 : 0, originY: 1 }}
                className={cn(
                  "max-w-[78%] rounded-[14px] px-2 py-1 text-[10px] leading-snug",
                  m.from === "me" ? "self-end bg-bubble-out text-white" : "self-start bg-bubble-in",
                )}
              >
                {m.text}
              </motion.div>
            ))}
            {typing && (
              <motion.div
                key="typing"
                layout
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={springy}
                style={{ originX: 0, originY: 1 }}
                className="flex gap-0.5 self-start rounded-[14px] bg-bubble-in px-2.5 py-2"
              >
                {[0, 1, 2].map((d) => (
                  <motion.span
                    key={d}
                    className="size-1 rounded-full bg-black/40"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/** Deterministic waveform bars that move while `active`. */
function Waveform({ bars, active, className }: { bars: number; active: boolean; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className={cn("flex items-center", className)}>
      {Array.from({ length: bars }, (_, i) => {
        const base = 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45));
        return (
          <motion.span
            key={i}
            className="h-full w-[2px] origin-center rounded-full bg-current"
            initial={{ scaleY: base }}
            animate={active && !reduce ? { scaleY: [base, Math.min(1, base + 0.45), base * 0.5, base] } : { scaleY: base }}
            transition={{ duration: 1.1 + (i % 5) * 0.15, repeat: Infinity, ease: "easeInOut", delay: (i % 7) * 0.08 }}
          />
        );
      })}
    </div>
  );
}
