"use client";

import { AudioLines, Check, Clapperboard, Gamepad2, Lightbulb, MessageSquareText, Route, Users } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import { easeOut, SectionHeader, springy, Waveform, Widget } from "./widget";

const STEP_MS = 5200;

const steps = [
  {
    id: "cast",
    icon: Users,
    title: "Cast your two people",
    body: "Give each side a name and a photo. The right side sends blue bubbles and the left side gets gray ones, just like a real thread.",
    tip: "Real-sounding first names make the story feel overheard.",
  },
  {
    id: "script",
    icon: MessageSquareText,
    title: "Write the conversation",
    body: "Type messages, drag to reorder, drop in images. Each bubble becomes a beat on the timeline.",
    tip: "Put the conflict in the first message. You have about a second to hook someone.",
  },
  {
    id: "voice",
    icon: AudioLines,
    title: "Give every bubble a voice",
    body: "Pick a voice and speed for each person, then generate voiceovers. Bubbles appear exactly when their line is spoken.",
    tip: "Two contrasting voices keep the listener oriented without reading.",
  },
  {
    id: "background",
    icon: Gamepad2,
    title: "Drop it over gameplay",
    body: "Choose Minecraft parkour from the library or upload your own clip. Crop and zoom it to fill 9:16.",
    tip: "Busy, endless gameplay keeps eyes on screen while ears follow the story.",
  },
  {
    id: "export",
    icon: Clapperboard,
    title: "Preview and export",
    body: "Scrub the preview, then render a 1080 × 1920 MP4 right in your browser, ready for Shorts, Reels and TikTok.",
    tip: "Keep it under 60 seconds to qualify everywhere.",
  },
] as const;

type StepId = (typeof steps)[number]["id"];

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = inView && !paused && !reduce;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setActive((a) => (a + 1) % steps.length), STEP_MS);
    return () => clearTimeout(timer);
  }, [active, running]);

  const step = steps[active];

  return (
    <section aria-labelledby="how-it-works" className="space-y-5">
      <SectionHeader
        eyebrow="How it works"
        icon={Route}
        title={<span id="how-it-works">From blank thread to posted short in five steps.</span>}
        description="Tap any step to see what happens there. Everything saves in this browser as you go."
      />
      <Widget className="overflow-hidden" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div ref={ref} className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <ol className="flex flex-col gap-1 p-3 sm:p-4" aria-label="Steps">
            {steps.map(({ id, icon: Icon, title }, index) => {
              const selected = index === active;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setActive(index)}
                    aria-current={selected ? "step" : undefined}
                    className="relative flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    {selected && (
                      <motion.span
                        layoutId="how-step-highlight"
                        className="absolute inset-0 rounded-2xl bg-accent"
                        transition={springy}
                      />
                    )}
                    <span
                      className={cn(
                        "relative grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-300",
                        selected ? "gloss bg-primary text-primary-foreground" : index < active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {index < active ? <Check className="size-4.5" aria-hidden="true" /> : <Icon className="size-4.5" aria-hidden="true" />}
                    </span>
                    <span className="relative min-w-0 flex-1">
                      <span className="block text-[11px] font-medium text-muted-foreground tabular-nums">Step {index + 1}</span>
                      <span className={cn("block truncate text-[15px] font-medium transition-colors", selected ? "text-accent-foreground" : "text-foreground/80")}>
                        {title}
                      </span>
                      {selected && (
                        <span className="absolute inset-x-0 -bottom-1.5 h-0.5 overflow-hidden rounded-full bg-primary/15">
                          <motion.span
                            key={`${active}-${running}`}
                            className="block h-full origin-left rounded-full bg-primary"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: running ? 1 : 0 }}
                            transition={{ duration: running ? STEP_MS / 1000 : 0, ease: "linear" }}
                          />
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="relative flex min-h-[24rem] flex-col border-t bg-[radial-gradient(90%_70%_at_50%_30%,color-mix(in_oklab,var(--primary)_10%,transparent),transparent)] lg:border-t-0 lg:border-l">
            <div className="grid flex-1 place-items-center p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, scale: 0.94, filter: "blur(6px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 1.03, filter: "blur(6px)" }}
                  transition={{ duration: 0.4, ease: easeOut }}
                  className="w-full"
                >
                  <StepVisual id={step.id} />
                </motion.div>
              </AnimatePresence>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: easeOut }}
                className="space-y-3 border-t px-6 py-5"
              >
                <p className="text-[15px] leading-relaxed text-pretty text-foreground/85">{step.body}</p>
                <p className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {step.tip}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </Widget>
    </section>
  );
}

function StepVisual({ id }: { id: StepId }) {
  switch (id) {
    case "cast": return <CastVisual />;
    case "script": return <ScriptVisual />;
    case "voice": return <VoiceVisual />;
    case "background": return <BackgroundVisual />;
    case "export": return <ExportVisual />;
  }
}

const pop = (delay: number) => ({
  initial: { opacity: 0, scale: 0.7, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  transition: { ...springy, delay },
});

function CastVisual() {
  const people = [
    { name: "Maya", side: "Gray bubbles", voice: "Warm · 1.0×", gradient: "from-[#a5acb8] to-[#7d8492]" },
    { name: "You", side: "Blue bubbles", voice: "Bright · 1.1×", gradient: "from-[#5aa8ff] to-[#0a6cff]" },
  ];
  return (
    <div className="mx-auto flex max-w-sm items-center justify-center gap-4">
      {people.map((p, i) => (
        <motion.div key={p.name} {...pop(i * 0.12)} className="flex flex-1 flex-col items-center gap-3 rounded-3xl bg-card p-5 text-center shadow-lg ring-1 ring-foreground/5">
          <span className={cn("grid size-16 place-items-center rounded-full bg-gradient-to-b text-xl font-semibold text-white shadow-inner", p.gradient)}>
            {p.name[0]}
          </span>
          <span>
            <span className="block font-semibold">{p.name}</span>
            <span className="block text-xs text-muted-foreground">{p.side}</span>
          </span>
          <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">{p.voice}</span>
        </motion.div>
      ))}
    </div>
  );
}

function ScriptVisual() {
  const lines = [
    { me: false, text: "be honest. did you read my diary" },
    { me: true, text: "define read" },
    { me: false, text: "OMG" },
  ];
  return (
    <div className="mx-auto flex w-full max-w-xs flex-col gap-2 rounded-3xl bg-card p-4 shadow-lg ring-1 ring-foreground/5">
      {lines.map((l, i) => (
        <motion.span
          key={l.text}
          {...pop(0.15 + i * 0.35)}
          style={{ originX: l.me ? 1 : 0 }}
          className={cn("max-w-[80%] rounded-2xl px-3 py-1.5 text-sm", l.me ? "self-end bg-[#0a84ff] text-white" : "self-start bg-[#e9e9eb] text-black")}
        >
          {l.text}
        </motion.span>
      ))}
      <motion.span {...pop(1.3)} className="mt-1 flex items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-xs text-muted-foreground">
        <span className="h-3.5 w-px animate-pulse bg-primary" /> Add a message…
      </motion.span>
    </div>
  );
}

function VoiceVisual() {
  const [done, setDone] = useState(1);
  useEffect(() => {
    const timer = setInterval(() => setDone((d) => Math.min(6, d + 1)), 650);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="mx-auto w-full max-w-sm space-y-5 rounded-3xl bg-card p-5 shadow-lg ring-1 ring-foreground/5">
      <div className="flex items-center gap-3">
        <span className="gloss grid size-11 place-items-center rounded-full bg-primary text-primary-foreground">
          <AudioLines className="size-5" aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold">Generating voiceovers</span>
          <span className="block text-xs text-muted-foreground tabular-nums">{done} of 6 messages</span>
        </span>
        {done === 6 && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={springy} className="grid size-6 place-items-center rounded-full bg-emerald-500 text-white">
            <Check className="size-3.5" aria-hidden="true" />
          </motion.span>
        )}
      </div>
      <Waveform bars={36} className="h-14 justify-center text-primary" active={done < 6} />
      <Progress value={(done / 6) * 100} aria-label="Voiceover progress" />
    </div>
  );
}

function BackgroundVisual() {
  const cards = [
    { rotate: -10, x: -70, label: "Upload" },
    { rotate: 10, x: 70, label: "Your clip" },
    { rotate: 0, x: 0, label: "Minecraft parkour" },
  ];
  return (
    <div className="relative mx-auto h-64 w-full max-w-sm">
      {cards.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, rotate: 0, x: 0, y: 30 }}
          animate={{ opacity: 1, rotate: c.rotate, x: c.x, y: i === 2 ? 0 : 14 }}
          transition={{ ...springy, delay: i * 0.08 }}
          className="absolute top-0 left-1/2 -ml-[4.5rem] aspect-9/16 w-36 overflow-hidden rounded-2xl bg-muted shadow-xl ring-1 ring-foreground/10"
        >
          {i === 2 ? (
            <video className="size-full object-cover" src="/backgrounds/bg1.mp4" poster="/backgrounds/bg1.mp4.webp" autoPlay muted loop playsInline aria-hidden="true" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/backgrounds/bg1.mp4.webp" alt="" className="size-full object-cover opacity-50 grayscale" />
          )}
          <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/55 px-2 py-1 text-center text-[10px] font-medium text-white backdrop-blur">
            {c.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function ExportVisual() {
  const reduce = useReducedMotion();
  const [complete, setComplete] = useState(Boolean(reduce));
  const circumference = 2 * Math.PI * 42;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5">
      <div className="relative grid size-36 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="42" fill="none" strokeWidth="7" className="stroke-primary/12" />
          <motion.circle
            cx="50" cy="50" r="42" fill="none" strokeWidth="7" strokeLinecap="round"
            className="stroke-primary"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: reduce ? 0 : circumference }}
            animate={{ strokeDashoffset: 0 }}
            transition={{ duration: 2, ease: easeOut }}
            onAnimationComplete={() => setComplete(true)}
          />
        </svg>
        <AnimatePresence mode="wait">
          {complete ? (
            <motion.span key="done" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="gloss grid size-16 place-items-center rounded-full bg-primary text-primary-foreground">
              <Check className="size-8" strokeWidth={2.5} aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span key="rendering" exit={{ opacity: 0, scale: 0.8 }} className="text-sm font-medium text-muted-foreground">Rendering…</motion.span>
          )}
        </AnimatePresence>
      </div>
      <motion.div {...pop(0.3)} className="flex w-full items-center gap-3 rounded-2xl bg-card p-3 shadow-lg ring-1 ring-foreground/5">
        <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
          <Clapperboard className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">hoodie-heist.mp4</span>
          <span className="block text-xs text-muted-foreground">1080 × 1920 · ready to post</span>
        </span>
      </motion.div>
    </div>
  );
}
