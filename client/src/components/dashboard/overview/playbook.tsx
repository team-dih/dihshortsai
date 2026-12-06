"use client";

import { ChevronLeft, ChevronRight, Flame, Hourglass, MessageCircleWarning, Repeat2, Scissors, Telescope, Zap } from "lucide-react";
import { motion } from "motion/react";
import { useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { templates as catalog, type TemplateCategory } from "@/lib/template-catalog";
import { cn } from "@/lib/utils";

import { SectionHeader, springy, Widget } from "./widget";

const tips = [
  { icon: MessageCircleWarning, title: "Hook in bubble one", body: "Open mid-argument. “why is my name in your notes app” beats “hey”." },
  { icon: Zap, title: "Short bubbles hit harder", body: "Keep most messages under ten words so a new bubble lands every couple of seconds." },
  { icon: Flame, title: "Land the twist with a boom", body: "Turn on the vine boom for the reveal message. One per video, not five." },
  { icon: Scissors, title: "Trim the dead air", body: "Shave the silence off the end of each voiceover so the chat never stalls." },
  { icon: Repeat2, title: "End where it starts", body: "A last line that points back to the first one makes people watch it twice." },
];

export function Playbook() {
  const scroller = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * 300, behavior: "smooth" });

  return (
    <section aria-labelledby="playbook" className="space-y-5">
      <SectionHeader
        eyebrow="Hook playbook"
        icon={Flame}
        title={<span id="playbook">Small moves that keep people watching.</span>}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="icon-lg" className="rounded-full" aria-label="Previous tips" onClick={() => scroll(-1)}><ChevronLeft aria-hidden="true" /></Button>
            <Button variant="outline" size="icon-lg" className="rounded-full" aria-label="More tips" onClick={() => scroll(1)}><ChevronRight aria-hidden="true" /></Button>
          </div>
        }
      />
      <ul ref={scroller} className="-mx-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-2 pt-1 pb-4 [scrollbar-width:none]">
        {tips.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="w-[17rem] shrink-0 snap-start">
            <Widget interactive delay={i * 0.06} className="h-full gap-10 p-6">
              <div className="flex items-center justify-between">
                <span className={cn("gloss grid size-11 place-items-center rounded-2xl text-white", tint[i % tint.length])}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="text-5xl font-semibold tracking-[-0.06em] text-foreground/[0.07] tabular-nums">0{i + 1}</span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[17px] font-semibold tracking-tight">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            </Widget>
          </li>
        ))}
      </ul>
    </section>
  );
}

const tint = [
  "bg-gradient-to-b from-[#5aa8ff] to-[#0a6cff]",
  "bg-gradient-to-b from-[#7cc4ff] to-[#2f8bff]",
  "bg-gradient-to-b from-[#4f7dff] to-[#2a4fd6]",
  "bg-gradient-to-b from-[#6fb6ff] to-[#1366e8]",
  "bg-gradient-to-b from-[#8ab4ff] to-[#3a63f0]",
];

const categoryIcon: Record<TemplateCategory, typeof Flame> = { Stories: Hourglass, Interactive: Zap, Tools: Scissors };

export function ComingSoon() {
  const upcoming = catalog.filter((t) => t.status === "coming-soon");
  return (
    <section aria-labelledby="coming-soon" className="space-y-5">
      <SectionHeader
        eyebrow="On the loom"
        icon={Telescope}
        title={<span id="coming-soon">{upcoming.length} more formats are being woven.</span>}
        description="Reddit stories, quizzes, auto captions and an AI clipper are on the way. They will show up in Templates as they ship."
      />
      <Widget className="overflow-hidden py-5">
        <div className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="flex w-max animate-marquee gap-3 [--marquee-duration:60s] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[...upcoming, ...upcoming].map((t, i) => {
              const Icon = categoryIcon[t.category];
              return (
                <motion.div
                  key={`${t.slug}-${i}`}
                  whileHover={{ y: -3, scale: 1.03 }}
                  transition={springy}
                  aria-hidden={i >= upcoming.length}
                  className="flex w-64 shrink-0 items-start gap-3 rounded-2xl bg-muted/60 p-4 ring-1 ring-foreground/5"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 space-y-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{t.name}</span>
                      <Badge variant="secondary" className="shrink-0">Soon</Badge>
                    </span>
                    <span className="line-clamp-2 block text-xs leading-relaxed text-muted-foreground">{t.description}</span>
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </Widget>
    </section>
  );
}
