"use client";

import { ChevronLeft, ChevronRight, Flame, Info, Shuffle, Telescope } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { TemplateScreen } from "@/components/marketing/template-screen";
import { templates as catalog } from "@/lib/template-catalog";
import { cn } from "@/lib/utils";

import { SectionHeader, springy, Widget } from "./widget";

/* ------------------------------------------------------------------ */
/* Hook playbook (ref: mono chips with stickers + "Type your answer")  */
/* ------------------------------------------------------------------ */

const tips = [
  { chip: "Hook in bubble one", sticker: "star", body: "Open mid-argument. “why is my name in your notes app” beats “hey”." },
  { chip: "Short bubbles", sticker: "grid", body: "Keep most messages under ten words so a new bubble lands every couple of seconds." },
  { chip: "Boom the twist", sticker: "half", body: "Turn on the vine boom for the reveal message. One per video, not five." },
  { chip: "Trim dead air", sticker: "ring", body: "Shave the silence off the end of each voiceover so the chat never stalls." },
  { chip: "Loop the ending", sticker: "tri", body: "A last line that points back to the first one makes people watch it twice." },
] as const;

function Sticker({ kind }: { kind: (typeof tips)[number]["sticker"] }) {
  const common = "size-full";
  switch (kind) {
    case "star":
      return (
        <svg viewBox="0 0 40 40" className={common} aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#e43cf0" />
          <path d="M20 5l3 10 9-6-6 9 10 2-10 2 6 9-9-6-3 10-3-10-9 6 6-9-10-2 10-2-6-9 9 6z" fill="#7a1fd1" />
        </svg>
      );
    case "grid":
      return (
        <svg viewBox="0 0 40 40" className={common} aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#f59a3c" />
          <path d="M10 0v40M20 0v40M30 0v40M0 10h40M0 20h40M0 30h40" stroke="#ffd16b" strokeWidth="1.5" />
        </svg>
      );
    case "half":
      return (
        <svg viewBox="0 0 40 40" className={common} aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#1f5cff" />
          <path d="M0 24a20 20 0 0 1 40 0v4H0z" fill="#a6e05c" />
        </svg>
      );
    case "ring":
      return (
        <svg viewBox="0 0 40 40" className={common} aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#14b8a6" />
          <circle cx="20" cy="20" r="9" fill="none" stroke="#c8fff4" strokeWidth="5" />
        </svg>
      );
    case "tri":
      return (
        <svg viewBox="0 0 40 40" className={common} aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#6d5cff" />
          <path d="M20 9l12 21H8z" fill="#c9c2ff" />
        </svg>
      );
  }
}

export function Playbook() {
  const [active, setActive] = useState(0);
  const [typed, setTyped] = useState(0);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const body = tips[active].body;

  useEffect(() => {
    if (!inView) return;
    if (reduce) return;
    const timer = setInterval(() => setTyped((n) => (n >= body.length ? n : n + 1)), 22);
    return () => clearInterval(timer);
  }, [body, inView, reduce]);

  const select = (index: number) => {
    setActive(index);
    setTyped(0);
  };
  const shown = reduce ? body : body.slice(0, typed);

  return (
    <section aria-labelledby="playbook" className="scroll-mt-8 space-y-5">
      <SectionHeader
        eyebrow="Hook playbook"
        icon={Flame}
        title={<span id="playbook">Small moves that keep people watching.</span>}
        description="Pick a move. These are habits of shorts that get rewatched, and every one maps to a setting in the editor."
      />
      {/* Translucent bezel around a dark screen (ref: frosted phone edge). */}
      <Widget className="rounded-[2.6rem] bg-(--panel-2) p-3">
        <div ref={ref} className="relative overflow-hidden rounded-[2.1rem] bg-card p-5 sm:p-8">
          <div className="relative flex flex-wrap gap-3">
            {tips.map((tip, i) => (
              <motion.button
                key={tip.chip}
                type="button"
                onClick={() => select(i)}
                aria-pressed={i === active}
                whileHover={reduce ? undefined : { y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.96 }}
                transition={springy}
                className={cn(
                  "flex items-center gap-3 rounded-full py-2 pr-6 pl-2 font-mono text-sm tracking-wide uppercase outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  i === active ? "bg-foreground text-background" : "bg-(--panel-2) text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("size-9 shrink-0 transition-transform duration-300", i === active && "rotate-[-8deg] scale-110")}>
                  <Sticker kind={tip.sticker} />
                </span>
                {tip.chip}
              </motion.button>
            ))}
          </div>

          <div className="relative mt-6 flex items-center gap-3">
            <div className="relative min-h-16 flex-1 overflow-hidden rounded-[1.6rem] bg-(--panel-2) px-5 py-4">
              <p className="relative text-lg leading-snug sm:text-xl" aria-live="polite">
                {shown}
                <span aria-hidden="true" className="caret-glow ml-0.5 inline-block h-6 w-[3px] translate-y-1 rounded-full bg-primary" />
              </p>
            </div>
            <button
              type="button"
              onClick={() => select((active + 1) % tips.length)}
              aria-label="Next tip"
              className="grid size-16 shrink-0 place-items-center rounded-full bg-foreground text-background transition-transform hover:scale-105 active:scale-95"
            >
              <Shuffle className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </Widget>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Coming soon (ref: app icon with tilted card carousel + 3 buttons)   */
/* ------------------------------------------------------------------ */

export function ComingSoon() {
  const upcoming = catalog.filter((t) => t.status === "coming-soon");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [info, setInfo] = useState(false);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-80px" });
  const n = upcoming.length;

  useEffect(() => {
    if (paused || reduce || !inView || info) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % n), 3600);
    return () => clearTimeout(timer);
  }, [index, paused, reduce, inView, info, n]);

  const current = upcoming[index];
  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + n) % n);

  return (
    <section aria-labelledby="coming-soon" className="scroll-mt-8 space-y-5">
      <SectionHeader eyebrow="On the loom" icon={Telescope} title={<span id="coming-soon">{n} more formats are being woven.</span>} />
      <Widget className="overflow-hidden rounded-[2.6rem] bg-(--panel-2)" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div ref={ref} className="relative flex flex-col items-center px-4 pt-10 pb-8">
          {/* Big faded title behind the cards. */}
          <p aria-hidden="true" className="pointer-events-none absolute top-8 text-center text-6xl leading-[0.9] font-semibold tracking-[-0.05em] text-foreground/[0.09] select-none sm:text-8xl">
            coming<br />soon
          </p>

          <div className="relative h-[26rem] w-full max-w-3xl">
            {[-2, -1, 0, 1, 2].map((d) => {
              const t = upcoming[(index + d + n) % n];
              return (
                <motion.div
                  key={t.slug}
                  className="absolute top-24 left-1/2 w-40 -translate-x-1/2 sm:top-32"
                  initial={false}
                  animate={{
                    x: `${d * 120}%`,
                    rotate: d === 0 ? -3 : d * 5,
                    scale: d === 0 ? 1.08 : 0.86,
                    opacity: Math.abs(d) === 2 ? 0 : d === 0 ? 1 : 0.85,
                    zIndex: 10 - Math.abs(d),
                  }}
                  transition={springy}
                >
                  <div className="overflow-hidden rounded-2xl bg-card p-1.5 shadow-md ring-1 ring-foreground/10">
                    <TemplateScreen template={t} className="rounded-xl" />
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="relative z-20 -mt-4 min-h-14 text-center">
            <AnimatePresence mode="wait">
              <motion.div key={current.slug + info} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
                <p className="font-semibold">{current.name}</p>
                <p className="mx-auto max-w-sm text-sm text-muted-foreground">{info ? current.description : `${current.category} · Coming soon`}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="relative z-20 mt-5 flex gap-4">
            {[
              { label: "Previous format", icon: ChevronLeft, onClick: () => go(-1) },
              { label: info ? "Hide details" : "Show details", icon: Info, onClick: () => setInfo((v) => !v), pressed: info },
              { label: "Next format", icon: ChevronRight, onClick: () => go(1) },
            ].map(({ label, icon: Icon, onClick, pressed }) => (
              <motion.button
                key={label}
                type="button"
                onClick={onClick}
                aria-label={label}
                aria-pressed={pressed}
                whileHover={reduce ? undefined : { y: -2 }}
                whileTap={reduce ? undefined : { scale: 0.92 }}
                transition={springy}
                className={cn(
                  "grid size-14 place-items-center rounded-full text-white shadow-[0_2px_6px_-2px_#00000040,inset_0_1px_0_#ffffff26] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  pressed ? "bg-primary" : "bg-[#3a3a3e] dark:bg-[#2c2c30]",
                )}
              >
                <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
              </motion.button>
            ))}
          </div>
        </div>
      </Widget>
    </section>
  );
}
