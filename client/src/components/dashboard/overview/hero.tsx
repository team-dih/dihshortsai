"use client";

import { ArrowRight, Columns2, MessagesSquare, Sparkles, Volume2 } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { buttonVariants } from "@/components/ui/button";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, type TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";

import { springy, Waveform, Widget } from "./widget";

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const noop = () => () => {};

/** Creates a project from a template and opens it in the editor. */
export function useStartProject() {
  const router = useRouter();
  const ready = useProjectsReady();
  const createProject = useProjectStore((state) => state.createProject);
  const [starting, setStarting] = useState<TemplateId | null>(null);
  return {
    ready,
    starting,
    start(id: TemplateId) {
      if (!ready || starting) return;
      setStarting(id);
      router.push(editorHref(createProject(id)));
    },
  };
}

const formats = [
  { id: "fake-text", label: "Fake Text", hint: "iMessage story", icon: MessagesSquare, tilt: -3 },
  { id: "would-you-rather", label: "Would You Rather", hint: "Vote reveal", icon: Columns2, tilt: 2.5 },
] satisfies { id: TemplateId; label: string; hint: string; icon: typeof MessagesSquare; tilt: number }[];

export function OverviewHero() {
  const hello = useSyncExternalStore(noop, () => greeting(new Date().getHours()), () => "Welcome back");
  const { ready, starting, start } = useStartProject();
  const reduce = useReducedMotion();

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Widget className="overflow-hidden text-white lg:col-span-7">
        {/* Layered blue mesh: base gradient, two soft light blooms and a fine top sheen. */}
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(145deg,#0b5cff_0%,#1f7bff_45%,#5aa8ff_100%)]" />
        <div aria-hidden="true" className="absolute -top-24 -right-16 size-80 rounded-full bg-[#9fd0ff]/45 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-20 size-96 rounded-full bg-[#0034b8]/50 blur-3xl" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-white/40" />

        <div className="relative flex h-full flex-col gap-8 p-7 sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
              <Sparkles className="size-3.5" aria-hidden="true" /> {hello}
            </span>
            <span className="hidden text-xs font-medium text-white/70 sm:block">9:16 · 1080 × 1920 · MP4</span>
          </div>

          <div className="space-y-4">
            <h1 className="max-w-lg text-[2.4rem] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[3.2rem]">
              Turn a chat into a short people <span className="text-[#cfe6ff]">can&apos;t scroll past.</span>
            </h1>
            <p className="max-w-md text-[15px] leading-relaxed text-white/80">
              Write the conversation. Cliploom voices every message, drops it over gameplay and hands you a vertical MP4.
            </p>
          </div>

          <div className="mt-auto space-y-3">
            <p className="text-[11px] font-medium tracking-[0.14em] text-white/65 uppercase">Start with a format</p>
            <div className="flex flex-wrap items-center gap-3">
              {formats.map(({ id, label, hint, icon: Icon, tilt }, index) => (
                <motion.button
                  key={id}
                  type="button"
                  disabled={!ready || Boolean(starting)}
                  onClick={() => start(id)}
                  initial={reduce ? false : { opacity: 0, y: 16, rotate: 0 }}
                  animate={{ opacity: 1, y: 0, rotate: tilt }}
                  whileHover={reduce ? undefined : { rotate: 0, scale: 1.04, y: -2 }}
                  whileTap={reduce ? undefined : { scale: 0.95 }}
                  transition={{ ...springy, delay: reduce ? 0 : 0.35 + index * 0.08 }}
                  className={cn(
                    "gloss group flex items-center gap-3 rounded-2xl py-2.5 pr-4 pl-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-white/60 disabled:opacity-70",
                    index === 0 ? "bg-white text-[#0a3fa8]" : "bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-md",
                  )}
                >
                  <span className={cn("grid size-9 place-items-center rounded-xl", index === 0 ? "bg-[#0a6cff] text-white" : "bg-white/20")}>
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[15px] font-semibold">{starting === id ? "Opening…" : label}</span>
                    <span className={cn("block text-xs", index === 0 ? "text-[#0a3fa8]/65" : "text-white/70")}>{hint}</span>
                  </span>
                  <ArrowRight className="size-4 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
                </motion.button>
              ))}
              <Link href="/templates" className="ml-1 text-sm font-medium text-white/85 underline-offset-4 hover:text-white hover:underline">
                All templates
              </Link>
            </div>
          </div>
        </div>
      </Widget>

      <Widget delay={0.08} className="overflow-hidden lg:col-span-5">
        <LivePreview />
      </Widget>
    </div>
  );
}

const script = [
  { from: "them", text: "did you take my hoodie again" },
  { from: "me", text: "which hoodie 👀" },
  { from: "them", text: "the one in your story. rn." },
  { from: "me", text: "ok that's a lookalike" },
  { from: "them", text: "it has my NAME on it" },
  { from: "me", text: "…returning it now" },
] as const;

/** A looping mini reel: gameplay underneath, iMessage bubbles arriving in time with a "voice". */
function LivePreview() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20px" });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? script.length : 1);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (reduce || !inView) return;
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
  }, [count, inView, reduce]);

  const visible = script.slice(0, count).map((m, i) => ({ ...m, i })).slice(-4);
  const speaker = typing ? "them" : script[count - 1]?.from;

  return (
    <div ref={ref} className="relative flex h-full min-h-[26rem] items-center justify-center bg-[radial-gradient(120%_80%_at_50%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)] px-6 pt-12 pb-14">
      <span className="absolute top-5 left-6 text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">Live preview</span>

      {/* Floating spec chips. */}
      <motion.span
        aria-hidden="true"
        className="absolute top-[22%] left-4 z-10 hidden items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs font-medium shadow-lg ring-1 ring-foreground/10 backdrop-blur sm:inline-flex"
        animate={reduce ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <Volume2 className="size-3.5 text-primary" /> AI voice on every bubble
      </motion.span>
      <motion.span
        aria-hidden="true"
        className="absolute right-4 bottom-[18%] z-10 hidden items-center gap-1.5 rounded-full bg-card/90 px-3 py-1.5 text-xs font-medium shadow-lg ring-1 ring-foreground/10 backdrop-blur sm:inline-flex"
        animate={reduce ? undefined : { y: [0, 6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
      >
        <span className="size-1.5 rounded-full bg-emerald-500" /> Auto-scrolls in sync
      </motion.span>

      <div className="relative aspect-9/16 w-[13.5rem] overflow-hidden rounded-[2.1rem] bg-black shadow-[0_40px_80px_-30px_rgb(10_63_168/0.55)] ring-[6px] ring-foreground/90 dark:ring-white/10">
        <video
          className="absolute inset-0 size-full object-cover"
          src="/backgrounds/bg1.mp4"
          poster="/backgrounds/bg1.mp4.webp"
          autoPlay={!reduce}
          muted
          loop
          playsInline
          aria-label="Minecraft parkour background"
        />
        <div className="absolute inset-0 bg-black/10" />

        {/* Speaking indicator. */}
        <AnimatePresence>
          {speaker && (
            <motion.div
              key={speaker}
              initial={{ opacity: 0, y: -8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.9 }}
              transition={springy}
              className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md"
            >
              <Waveform bars={5} className={cn("h-2.5 gap-[2px]", speaker === "me" ? "text-[#5aa8ff]" : "text-white/80")} barClassName="w-[2px]" />
              {speaker === "me" ? "You" : "Maya"}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat card. */}
        <div className="absolute inset-x-2.5 top-[18%] overflow-hidden rounded-2xl bg-white text-black shadow-xl">
          <div className="flex flex-col items-center gap-0.5 border-b border-black/5 bg-[#f6f6f8] py-2">
            <span className="grid size-6 place-items-center rounded-full bg-gradient-to-b from-[#a5acb8] to-[#858c99] text-[10px] font-semibold text-white">M</span>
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
                    m.from === "me" ? "self-end bg-[#0a84ff] text-white" : "self-start bg-[#e9e9eb]",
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
                  className="flex gap-0.5 self-start rounded-[14px] bg-[#e9e9eb] px-2.5 py-2"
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

      <Link href="/templates" className={buttonVariants({ variant: "outline", size: "sm", className: "absolute right-5 bottom-5 rounded-full" })}>
        See formats
      </Link>
    </div>
  );
}
