"use client";

import { AudioLines, Check, Download, Lightbulb, Route } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import { easeOut, SectionHeader, springy, Waveform, Widget } from "./widget";

const STEP_MS = 5200;

const steps = [
  {
    id: "cast",
    short: "Cast",
    title: "Cast your two people",
    body: "Give each side a name and a photo. The right side sends blue bubbles and the left side gets gray ones, just like a real thread.",
    tip: "Real-sounding first names make the story feel overheard.",
  },
  {
    id: "script",
    short: "Script",
    title: "Write the conversation",
    body: "Type messages, drag to reorder, drop in images. Each bubble becomes a beat on the timeline.",
    tip: "Put the conflict in the first message. You have about a second to hook someone.",
  },
  {
    id: "voice",
    short: "Voice",
    title: "Give every bubble a voice",
    body: "Pick a voice and speed for each person, then generate voiceovers. Bubbles appear exactly when their line is spoken.",
    tip: "Two contrasting voices keep the listener oriented without reading.",
  },
  {
    id: "background",
    short: "Scene",
    title: "Drop it over gameplay",
    body: "Choose Minecraft parkour from the library or upload your own clip. Crop and zoom it to fill 9:16.",
    tip: "Busy, endless gameplay keeps eyes on screen while ears follow the story.",
  },
  {
    id: "export",
    short: "Export",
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
      <Widget className="grain overflow-hidden bg-(--panel)" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div ref={ref} className="flex flex-col">
          {/* Step picker (ref: weekday date picker with the selected day raised). */}
          <ol className="flex justify-center gap-1 px-2 pt-6 pb-2 sm:gap-4 sm:px-4" aria-label="Steps">
            {steps.map(({ id, short }, index) => {
              const selected = index === active;
              return (
                <li key={id} className="flex flex-col items-center gap-2">
                  <span className={cn("text-[10px] font-medium tracking-[0.1em] uppercase transition-colors sm:text-[11px]", selected ? "text-foreground" : "text-muted-foreground")}>{short}</span>
                  <span className="relative h-2 w-3">
                    {selected && (
                      <motion.span layoutId="how-step-caret" transition={springy} className="absolute inset-0 bg-foreground [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActive(index)}
                    aria-current={selected ? "step" : undefined}
                    aria-label={`Step ${index + 1}: ${steps[index].title}`}
                    className="relative grid h-20 w-[3.4rem] place-items-center rounded-full sm:h-24 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:w-[4.5rem]"
                  >
                    <span className="recess absolute inset-0 rounded-full bg-(--panel-2)" />
                    {selected && (
                      <motion.span
                        layoutId="how-step-pill"
                        transition={springy}
                        className="absolute -inset-1 -top-2 -bottom-2 rounded-full bg-card shadow-[0_18px_30px_-12px_#0a3fa84d,0_0_0_1px_var(--widget-ring)]"
                      />
                    )}
                    <span
                      className={cn(
                        "relative grid size-10 place-items-center rounded-full text-lg sm:size-12 font-semibold tabular-nums transition-all duration-300",
                        selected ? "capsule size-12 text-xl sm:size-14" : "text-muted-foreground ring-1 ring-foreground/10",
                      )}
                    >
                      {index < active ? <Check className="size-5 text-primary" aria-hidden="true" /> : index + 1}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mx-auto mt-3 h-1 w-40 overflow-hidden rounded-full bg-foreground/10">
            <motion.span
              key={`${active}-${running}`}
              className="block h-full origin-left rounded-full bg-primary"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: running ? 1 : 0 }}
              transition={{ duration: running ? STEP_MS / 1000 : 0, ease: "linear" }}
            />
          </div>

          <div className="mt-6 grid border-t lg:grid-cols-2">
            <div className="relative grid min-h-[22rem] place-items-center bg-[radial-gradient(70%_70%_at_50%_40%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent)] p-6">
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
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.35, ease: easeOut }}
                className="flex flex-col justify-center gap-4 border-t p-7 sm:p-10 lg:border-t-0 lg:border-l"
              >
                <span className="text-sm font-medium text-primary tabular-nums">Step {active + 1} of {steps.length}</span>
                <h3 className="text-3xl font-semibold tracking-[-0.04em] text-balance">{step.title}</h3>
                <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground">{step.body}</p>
                <p className="glass flex items-start gap-2.5 rounded-2xl p-3.5 text-sm">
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
  useEffect(() => {
    if (reduce) return;
    const timer = setTimeout(() => setComplete(true), 1400);
    return () => clearTimeout(timer);
  }, [reduce]);
  const cards = [
    { src: "/demos/wyr.webp", rotate: -14, x: -64 },
    { src: "/backgrounds/bg1.mp4.webp", rotate: 12, x: 64 },
    { src: "/demos/faketext.webp", rotate: 0, x: 0 },
  ];
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-6">
      <div className="relative h-52 w-full">
        {/* Halo behind the fan (ref: export cards on a soft arc). */}
        <div aria-hidden="true" className="absolute inset-x-6 top-6 bottom-0 rounded-t-full bg-gradient-to-b from-primary/10 to-transparent" />
        {cards.map((c, i) => (
          <motion.div
            key={c.src}
            initial={{ opacity: 0, y: 30, rotate: 0, x: 0 }}
            animate={{ opacity: 1, y: i === 2 ? 0 : 12, rotate: c.rotate, x: c.x }}
            transition={{ ...springy, delay: i * 0.08 }}
            className="absolute top-0 left-1/2 -ml-14 aspect-9/16 w-28 overflow-hidden rounded-2xl bg-muted shadow-xl ring-4 ring-card"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.src} alt="" className="size-full object-cover" />
          </motion.div>
        ))}
        <AnimatePresence>
          {complete && (
            <motion.span
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 16 }}
              className="absolute top-3 left-1/2 ml-8 grid size-9 place-items-center rounded-full bg-emerald-500 text-white shadow-lg ring-4 ring-card"
            >
              <Check className="size-5" strokeWidth={3} aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <span className="capsule inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold">
        {complete ? <Check className="size-4" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
        {complete ? "Exported · 1080 × 1920" : "Exporting MP4…"}
      </span>
    </div>
  );
}
